use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Mint, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{Position, Vault, Withdrawn},
};

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub backer: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.merchant.as_ref()],
        bump = vault.bump,
        has_one = share_mint,
        has_one = reserve,
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut)]
    pub share_mint: Box<Account<'info, Mint>>,
    #[account(mut)]
    pub reserve: Box<Account<'info, TokenAccount>>,
    #[account(mut, token::authority = backer, token::mint = reserve.mint)]
    pub backer_usdc: Box<Account<'info, TokenAccount>>,
    #[account(mut, token::authority = backer, token::mint = share_mint)]
    pub backer_shares: Box<Account<'info, TokenAccount>>,
    /// Created here too, for shares that arrived by transfer rather than deposit.
    #[account(
        init_if_needed,
        payer = backer,
        space = 8 + Position::INIT_SPACE,
        seeds = [POSITION_SEED, vault.key().as_ref(), backer.key().as_ref()],
        bump
    )]
    pub position: Box<Account<'info, Position>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

/// Burn shares for their USDC value. Only idle funds can be paid out; capital that is out
/// with the merchant comes back to the reserve when the draw is repaid.
/// Allowed in every vault status, so backers can always exit with what is left.
pub fn handle_withdraw(ctx: Context<Withdraw>, shares: u64) -> Result<()> {
    require!(shares > 0, PoolxError::ZeroAmount);

    let idle = ctx.accounts.reserve.amount;
    let nav = ctx.accounts.vault.nav(idle)?;
    let supply = ctx.accounts.share_mint.supply;
    let amount = math::amount_for_shares(shares, supply, nav)?;
    require!(amount > 0, PoolxError::ZeroAmount);
    require!(amount <= idle, PoolxError::InsufficientIdle);

    token::burn(
        CpiContext::new(
            ctx.accounts.token_program.key(),
            Burn {
                mint: ctx.accounts.share_mint.to_account_info(),
                from: ctx.accounts.backer_shares.to_account_info(),
                authority: ctx.accounts.backer.to_account_info(),
            },
        ),
        shares,
    )?;

    let merchant = ctx.accounts.vault.merchant;
    let seeds: &[&[u8]] = &[VAULT_SEED, merchant.as_ref(), &[ctx.accounts.vault.bump]];
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.key(),
            Transfer {
                from: ctx.accounts.reserve.to_account_info(),
                to: ctx.accounts.backer_usdc.to_account_info(),
                authority: ctx.accounts.vault.to_account_info(),
            },
            &[seeds],
        ),
        amount,
    )?;

    let position = &mut ctx.accounts.position;
    position.vault = ctx.accounts.vault.key();
    position.backer = ctx.accounts.backer.key();
    position.withdrawn = math::add(position.withdrawn, amount)?;
    position.bump = ctx.bumps.position;

    emit!(Withdrawn {
        vault: ctx.accounts.vault.key(),
        backer: ctx.accounts.backer.key(),
        amount,
        shares,
        nav_after: math::sub(nav, amount)?,
        supply_after: math::sub(supply, shares)?,
    });
    Ok(())
}
