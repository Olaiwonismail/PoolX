use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{Draw, DrawStatus, Drawn, MerchantProfile, MerchantStatus, Vault, VaultStatus},
};

#[derive(Accounts)]
pub struct DrawCapital<'info> {
    #[account(mut)]
    pub merchant: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, merchant.key().as_ref()],
        bump = vault.bump,
        has_one = merchant,
        has_one = reserve,
        has_one = profile,
    )]
    pub vault: Box<Account<'info, Vault>>,
    /// A merchant whose verification was pulled (or who edited their details and is back in
    /// review) cannot take new capital.
    #[account(constraint = profile.status == MerchantStatus::Verified @ PoolxError::MerchantNotVerified)]
    pub profile: Box<Account<'info, MerchantProfile>>,
    #[account(
        init,
        payer = merchant,
        space = 8 + Draw::INIT_SPACE,
        seeds = [DRAW_SEED, vault.key().as_ref(), vault.draw_count.to_le_bytes().as_ref()],
        bump
    )]
    pub draw: Box<Account<'info, Draw>>,
    #[account(mut)]
    pub reserve: Box<Account<'info, TokenAccount>>,
    /// Must be the vault's whitelisted payout account; funds can go nowhere else.
    #[account(mut, address = vault.payout @ PoolxError::PayoutMismatch)]
    pub payout: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handle_draw(ctx: Context<DrawCapital>, amount: u64) -> Result<()> {
    let vault = &ctx.accounts.vault;
    require!(amount > 0, PoolxError::ZeroAmount);
    require!(vault.status == VaultStatus::Active, PoolxError::VaultNotActive);
    require!(!vault.open_draw, PoolxError::DrawAlreadyOpen);
    require!(amount <= ctx.accounts.reserve.amount, PoolxError::InsufficientIdle);
    require!(amount <= vault.credit_limit()?, PoolxError::AboveCreditLimit);

    let merchant = vault.merchant;
    let seeds: &[&[u8]] = &[VAULT_SEED, merchant.as_ref(), &[vault.bump]];
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.key(),
            Transfer {
                from: ctx.accounts.reserve.to_account_info(),
                to: ctx.accounts.payout.to_account_info(),
                authority: ctx.accounts.vault.to_account_info(),
            },
            &[seeds],
        ),
        amount,
    )?;

    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    let index = vault.draw_count;
    let due_at = now
        .checked_add(vault.term_secs)
        .ok_or_else(|| error!(PoolxError::MathOverflow))?;

    let draw = &mut ctx.accounts.draw;
    draw.vault = vault.key();
    draw.index = index;
    draw.principal = amount;
    draw.drawn_at = now;
    draw.due_at = due_at;
    draw.status = DrawStatus::Open;
    draw.bump = ctx.bumps.draw;

    vault.outstanding_principal = amount;
    vault.open_draw = true;
    vault.draw_count = index.checked_add(1).ok_or_else(|| error!(PoolxError::MathOverflow))?;
    vault.total_drawn = math::add(vault.total_drawn, amount)?;

    emit!(Drawn {
        vault: vault.key(),
        index,
        amount,
        due_at,
    });
    Ok(())
}
