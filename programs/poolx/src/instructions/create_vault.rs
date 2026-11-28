use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    state::{Config, MerchantProfile, MerchantStatus, Vault, VaultCreated, VaultStatus},
};

#[derive(Accounts)]
pub struct CreateVault<'info> {
    #[account(mut)]
    pub merchant: Signer<'info>,
    #[account(mut, seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Box<Account<'info, Config>>,
    /// Only merchants the risk team has verified can open a vault.
    #[account(
        mut,
        seeds = [MERCHANT_SEED, merchant.key().as_ref()],
        bump = profile.bump,
        constraint = profile.status == MerchantStatus::Verified @ PoolxError::MerchantNotVerified,
    )]
    pub profile: Box<Account<'info, MerchantProfile>>,
    #[account(
        init,
        payer = merchant,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, merchant.key().as_ref()],
        bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        init,
        payer = merchant,
        seeds = [SHARES_SEED, vault.key().as_ref()],
        bump,
        mint::decimals = USDC_DECIMALS,
        mint::authority = vault,
    )]
    pub share_mint: Box<Account<'info, Mint>>,
    #[account(
        init,
        payer = merchant,
        seeds = [RESERVE_SEED, vault.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = vault,
    )]
    pub reserve: Box<Account<'info, TokenAccount>>,
    #[account(
        init,
        payer = merchant,
        seeds = [BOND_SEED, vault.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = vault,
    )]
    pub bond_reserve: Box<Account<'info, TokenAccount>>,
    #[account(address = config.usdc_mint)]
    pub usdc_mint: Box<Account<'info, Mint>>,
    /// Pays the bond and becomes the vault's whitelisted payout account.
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = merchant,
    )]
    pub merchant_usdc: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handle_create_vault(
    ctx: Context<CreateVault>,
    name: String,
    operator_fee_bps: u16,
    term_secs: i64,
    bond_amount: u64,
) -> Result<()> {
    require!(
        !name.is_empty() && name.len() <= MAX_NAME_LEN,
        PoolxError::InvalidName
    );
    require!(operator_fee_bps <= MAX_OPERATOR_FEE_BPS, PoolxError::FeeTooHigh);
    require!(
        (MIN_TERM_SECS..=MAX_TERM_SECS).contains(&term_secs),
        PoolxError::InvalidTerm
    );
    require!(bond_amount >= MIN_BOND, PoolxError::BondTooSmall);

    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.key(),
            Transfer {
                from: ctx.accounts.merchant_usdc.to_account_info(),
                to: ctx.accounts.bond_reserve.to_account_info(),
                authority: ctx.accounts.merchant.to_account_info(),
            },
        ),
        bond_amount,
    )?;

    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    vault.merchant = ctx.accounts.merchant.key();
    vault.profile = ctx.accounts.profile.key();
    vault.name = name.clone();
    vault.payout = ctx.accounts.merchant_usdc.key();
    vault.share_mint = ctx.accounts.share_mint.key();
    vault.reserve = ctx.accounts.reserve.key();
    vault.bond_reserve = ctx.accounts.bond_reserve.key();
    vault.bond_amount = bond_amount;
    vault.operator_fee_bps = operator_fee_bps;
    vault.term_secs = term_secs;
    vault.tier = MIN_TIER;
    vault.status = VaultStatus::Active;
    vault.created_at = now;
    vault.bump = ctx.bumps.vault;
    vault.shares_bump = ctx.bumps.share_mint;
    vault.reserve_bump = ctx.bumps.reserve;
    vault.bond_bump = ctx.bumps.bond_reserve;

    ctx.accounts.profile.vault = vault.key();
    let config = &mut ctx.accounts.config;
    config.vault_count = config.vault_count.saturating_add(1);

    emit!(VaultCreated {
        vault: vault.key(),
        merchant: vault.merchant,
        name,
        bond: bond_amount,
        operator_fee_bps,
        term_secs,
    });
    Ok(())
}
