//! PoolX: community-backed liquidity vaults for P2P crypto merchants.
//!
//! Backers deposit USDC into a merchant's vault and receive share tokens. The merchant posts a
//! bond that can never be drawn, draws working capital up to a tier-based multiple of that bond,
//! and repays principal plus profit. Profit raises the share price; an unpaid draw past its
//! deadline lets anyone liquidate the bond to backers.
//!
//! Merchants register a profile first; only profiles the risk team verifies can open a vault
//! or take new capital.

pub mod constants;
pub mod error;
pub mod instructions;
pub mod math;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("DYhBUjcLnnwyMQYxPh9EjnXPQRg96yVdDeAw2db9CGEc");

#[program]
pub mod poolx {
    use super::*;

    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        protocol_fee_bps: u16,
        grace_secs: i64,
    ) -> Result<()> {
        instructions::initialize_config::handle_initialize_config(ctx, protocol_fee_bps, grace_secs)
    }

    pub fn faucet(ctx: Context<Faucet>, amount: u64) -> Result<()> {
        instructions::faucet::handle_faucet(ctx, amount)
    }

    pub fn register_merchant(ctx: Context<RegisterMerchant>, details: MerchantDetails) -> Result<()> {
        instructions::merchant::handle_register_merchant(ctx, details)
    }

    pub fn update_merchant(ctx: Context<UpdateMerchant>, details: MerchantDetails) -> Result<()> {
        instructions::merchant::handle_update_merchant(ctx, details)
    }

    pub fn review_merchant(ctx: Context<ReviewMerchant>, status: MerchantStatus, note: String) -> Result<()> {
        instructions::merchant::handle_review_merchant(ctx, status, note)
    }

    pub fn create_vault(
        ctx: Context<CreateVault>,
        name: String,
        operator_fee_bps: u16,
        term_secs: i64,
        bond_amount: u64,
    ) -> Result<()> {
        instructions::create_vault::handle_create_vault(
            ctx,
            name,
            operator_fee_bps,
            term_secs,
            bond_amount,
        )
    }

    pub fn top_up_bond(ctx: Context<TopUpBond>, amount: u64) -> Result<()> {
        instructions::top_up_bond::handle_top_up_bond(ctx, amount)
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        instructions::deposit::handle_deposit(ctx, amount)
    }

    pub fn withdraw(ctx: Context<Withdraw>, shares: u64) -> Result<()> {
        instructions::withdraw::handle_withdraw(ctx, shares)
    }

    pub fn draw(ctx: Context<DrawCapital>, amount: u64) -> Result<()> {
        instructions::draw::handle_draw(ctx, amount)
    }

    pub fn repay(ctx: Context<Repay>, gross_returned: u64, report: TradeReport) -> Result<()> {
        instructions::repay::handle_repay(ctx, gross_returned, report)
    }

    pub fn liquidate(ctx: Context<Liquidate>) -> Result<()> {
        instructions::liquidate::handle_liquidate(ctx)
    }

    pub fn set_vault_status(ctx: Context<SetVaultStatus>, status: VaultStatus) -> Result<()> {
        instructions::admin::handle_set_vault_status(ctx, status)
    }

    pub fn set_faucet(ctx: Context<SetFaucet>, enabled: bool) -> Result<()> {
        instructions::admin::handle_set_faucet(ctx, enabled)
    }

    pub fn set_admin(ctx: Context<SetAdmin>, new_admin: Pubkey) -> Result<()> {
        instructions::admin::handle_set_admin(ctx, new_admin)
    }
}
