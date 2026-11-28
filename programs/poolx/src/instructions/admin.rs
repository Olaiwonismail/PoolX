use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::PoolxError,
    state::{Config, StatusChanged, Vault, VaultStatus},
};

/// Risk-committee controls: freeze a merchant's new draws or reactivate them.
#[derive(Accounts)]
pub struct SetVaultStatus<'info> {
    pub admin: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ PoolxError::Unauthorized,
    )]
    pub config: Box<Account<'info, Config>>,
    #[account(mut, seeds = [VAULT_SEED, vault.merchant.as_ref()], bump = vault.bump)]
    pub vault: Box<Account<'info, Vault>>,
}

pub fn handle_set_vault_status(ctx: Context<SetVaultStatus>, status: VaultStatus) -> Result<()> {
    require!(status != VaultStatus::Defaulted, PoolxError::InvalidStatus);
    require!(
        ctx.accounts.vault.status != VaultStatus::Defaulted,
        PoolxError::VaultDefaulted
    );
    let vault = &mut ctx.accounts.vault;
    vault.status = status;
    emit!(StatusChanged {
        vault: vault.key(),
        status,
    });
    Ok(())
}

#[derive(Accounts)]
pub struct SetFaucet<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ PoolxError::Unauthorized,
    )]
    pub config: Box<Account<'info, Config>>,
}

pub fn handle_set_faucet(ctx: Context<SetFaucet>, enabled: bool) -> Result<()> {
    ctx.accounts.config.faucet_enabled = enabled;
    Ok(())
}

/// Hand the admin role (merchant reviews, freezes) to another key, e.g. a multisig.
#[derive(Accounts)]
pub struct SetAdmin<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ PoolxError::Unauthorized,
    )]
    pub config: Box<Account<'info, Config>>,
}

pub fn handle_set_admin(ctx: Context<SetAdmin>, new_admin: Pubkey) -> Result<()> {
    ctx.accounts.config.admin = new_admin;
    Ok(())
}
