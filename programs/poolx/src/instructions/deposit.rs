use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{self, Mint, MintTo, Token, TokenAccount, Transfer},
};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{Deposited, Position, Vault, VaultStatus},
};

#[derive(Accounts)]
pub struct Deposit<'info> {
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
    #[account(
        init_if_needed,
        payer = backer,
        associated_token::mint = share_mint,
        associated_token::authority = backer,
    )]
    pub backer_shares: Box<Account<'info, TokenAccount>>,
    #[account(
        init_if_needed,
        payer = backer,
        space = 8 + Position::INIT_SPACE,
        seeds = [POSITION_SEED, vault.key().as_ref(), backer.key().as_ref()],
        bump
    )]
    pub position: Box<Account<'info, Position>>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn handle_deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
    require!(amount > 0, PoolxError::ZeroAmount);
    require!(
        ctx.accounts.vault.status == VaultStatus::Active,
        PoolxError::VaultNotActive
    );

    let nav = ctx.accounts.vault.nav(ctx.accounts.reserve.amount)?;
    let supply = ctx.accounts.share_mint.supply;
    let shares = math::shares_for_deposit(amount, supply, nav)?;
    require!(shares > 0, PoolxError::DepositTooSmall);

    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.key(),
            Transfer {
                from: ctx.accounts.backer_usdc.to_account_info(),
                to: ctx.accounts.reserve.to_account_info(),
                authority: ctx.accounts.backer.to_account_info(),
            },
        ),
        amount,
    )?;

    let merchant = ctx.accounts.vault.merchant;
    let seeds: &[&[u8]] = &[VAULT_SEED, merchant.as_ref(), &[ctx.accounts.vault.bump]];
    token::mint_to(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.key(),
            MintTo {
                mint: ctx.accounts.share_mint.to_account_info(),
                to: ctx.accounts.backer_shares.to_account_info(),
                authority: ctx.accounts.vault.to_account_info(),
            },
            &[seeds],
        ),
        shares,
    )?;

    let position = &mut ctx.accounts.position;
    position.vault = ctx.accounts.vault.key();
    position.backer = ctx.accounts.backer.key();
    position.deposited = math::add(position.deposited, amount)?;
    position.bump = ctx.bumps.position;

    emit!(Deposited {
        vault: ctx.accounts.vault.key(),
        backer: ctx.accounts.backer.key(),
        amount,
        shares,
        nav_after: math::add(nav, amount)?,
        supply_after: math::add(supply, shares)?,
    });
    Ok(())
}
