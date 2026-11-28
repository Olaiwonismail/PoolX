use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{BondToppedUp, Vault, VaultStatus},
};

#[derive(Accounts)]
pub struct TopUpBond<'info> {
    pub merchant: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, merchant.key().as_ref()],
        bump = vault.bump,
        has_one = merchant,
        has_one = bond_reserve,
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut)]
    pub bond_reserve: Box<Account<'info, TokenAccount>>,
    #[account(mut, token::authority = merchant, token::mint = bond_reserve.mint)]
    pub merchant_usdc: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

pub fn handle_top_up_bond(ctx: Context<TopUpBond>, amount: u64) -> Result<()> {
    require!(amount > 0, PoolxError::ZeroAmount);
    require!(
        ctx.accounts.vault.status != VaultStatus::Defaulted,
        PoolxError::VaultDefaulted
    );

    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.key(),
            Transfer {
                from: ctx.accounts.merchant_usdc.to_account_info(),
                to: ctx.accounts.bond_reserve.to_account_info(),
                authority: ctx.accounts.merchant.to_account_info(),
            },
        ),
        amount,
    )?;

    let vault = &mut ctx.accounts.vault;
    vault.bond_amount = math::add(vault.bond_amount, amount)?;
    emit!(BondToppedUp {
        vault: vault.key(),
        amount,
        new_bond: vault.bond_amount,
    });
    Ok(())
}
