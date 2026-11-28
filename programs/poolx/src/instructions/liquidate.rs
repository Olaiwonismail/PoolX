use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{Config, Draw, DrawStatus, Liquidated, Vault, VaultStatus},
};

/// Permissionless: once a draw is past due + grace, anyone can move the merchant's bond into
/// the reserve for backers. No admin, no trust needed.
#[derive(Accounts)]
pub struct Liquidate<'info> {
    pub keeper: Signer<'info>,
    #[account(seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Box<Account<'info, Config>>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.merchant.as_ref()],
        bump = vault.bump,
        has_one = reserve,
        has_one = bond_reserve,
        has_one = share_mint,
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, has_one = vault)]
    pub draw: Box<Account<'info, Draw>>,
    pub share_mint: Box<Account<'info, Mint>>,
    #[account(mut)]
    pub reserve: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub bond_reserve: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

pub fn handle_liquidate(ctx: Context<Liquidate>) -> Result<()> {
    let draw = &ctx.accounts.draw;
    require!(draw.status == DrawStatus::Open, PoolxError::DrawNotOpen);

    let now = Clock::get()?.unix_timestamp;
    let deadline = draw
        .due_at
        .checked_add(ctx.accounts.config.grace_secs)
        .ok_or_else(|| error!(PoolxError::MathOverflow))?;
    require!(now > deadline, PoolxError::NotYetLiquidatable);

    let outstanding = ctx.accounts.vault.outstanding_principal;
    let recovered = outstanding.min(ctx.accounts.bond_reserve.amount);
    let loss = math::sub(outstanding, recovered)?;
    let nav_after = math::add(ctx.accounts.reserve.amount, recovered)?;
    let supply = ctx.accounts.share_mint.supply;

    if recovered > 0 {
        let merchant = ctx.accounts.vault.merchant;
        let seeds: &[&[u8]] = &[VAULT_SEED, merchant.as_ref(), &[ctx.accounts.vault.bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.bond_reserve.to_account_info(),
                    to: ctx.accounts.reserve.to_account_info(),
                    authority: ctx.accounts.vault.to_account_info(),
                },
                &[seeds],
            ),
            recovered,
        )?;
    }

    let draw = &mut ctx.accounts.draw;
    draw.status = DrawStatus::Defaulted;
    draw.closed_at = now;
    draw.recovered = recovered;
    draw.price_after = crate::state::share_price(nav_after, supply)?;

    // The unrecovered principal is written off: NAV drops to what is actually in the reserve.
    let vault = &mut ctx.accounts.vault;
    vault.outstanding_principal = 0;
    vault.open_draw = false;
    vault.bond_amount = vault.bond_amount.saturating_sub(recovered);
    vault.total_losses = math::add(vault.total_losses, loss)?;
    vault.defaults = vault.defaults.saturating_add(1);
    vault.on_time_streak = 0;
    vault.status = VaultStatus::Defaulted;

    emit!(Liquidated {
        vault: vault.key(),
        index: draw.index,
        outstanding,
        recovered,
        loss,
        nav_after,
        supply,
    });
    Ok(())
}
