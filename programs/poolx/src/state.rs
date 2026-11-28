use anchor_lang::prelude::*;

use crate::{constants::*, error::PoolxError};

/// Protocol-wide settings. Admin is a single key on devnet; a Squads multisig in production.
#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    /// The stablecoin vaults accept. On devnet this is the program's own test USDC mint.
    pub usdc_mint: Pubkey,
    /// Collects the protocol's cut of profit (seeds the insurance fund later).
    pub treasury: Pubkey,
    pub protocol_fee_bps: u16,
    /// Time after a draw's due date before anyone may liquidate the bond.
    pub grace_secs: i64,
    pub faucet_enabled: bool,
    pub vault_count: u64,
    pub bump: u8,
    pub mint_bump: u8,
    pub treasury_bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum VaultStatus {
    Active,
    Frozen,
    Defaulted,
}

/// One merchant's liquidity vault. Backers hold its share token; the merchant's bond sits
/// in a separate account that can never be drawn.
#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub merchant: Pubkey,
    #[max_len(32)]
    pub name: String,
    /// The only token account draws can be sent to (the merchant's exchange deposit route).
    pub payout: Pubkey,
    pub share_mint: Pubkey,
    pub reserve: Pubkey,
    pub bond_reserve: Pubkey,

    pub bond_amount: u64,
    /// Merchant's cut of gross profit for running the trades.
    pub operator_fee_bps: u16,
    pub term_secs: i64,
    pub tier: u8,
    pub status: VaultStatus,

    /// Principal currently out with the merchant. Counted at par in NAV.
    pub outstanding_principal: u64,
    pub open_draw: bool,
    pub draw_count: u64,

    // Track record, shown to backers.
    pub total_drawn: u64,
    pub total_backer_profit: u64,
    pub total_operator_fees: u64,
    pub total_protocol_fees: u64,
    pub total_losses: u64,
    pub cycles_completed: u32,
    pub on_time_cycles: u32,
    pub late_cycles: u32,
    pub defaults: u32,
    pub on_time_streak: u32,
    pub created_at: i64,

    pub bump: u8,
    pub shares_bump: u8,
    pub reserve_bump: u8,
    pub bond_bump: u8,
}

impl Vault {
    /// Net asset value backing the share token: idle funds plus principal out on a draw.
    pub fn nav(&self, idle: u64) -> Result<u64> {
        idle.checked_add(self.outstanding_principal)
            .ok_or_else(|| error!(PoolxError::MathOverflow))
    }

    /// Most the merchant may have out at once at their current tier.
    pub fn credit_limit(&self) -> Result<u64> {
        let v = (self.bond_amount as u128)
            .checked_mul(tier_draw_multiple_bps(self.tier) as u128)
            .ok_or_else(|| error!(PoolxError::MathOverflow))?
            / BPS_DENOMINATOR as u128;
        u64::try_from(v).map_err(|_| error!(PoolxError::MathOverflow))
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum DrawStatus {
    Open,
    Repaid,
    RepaidLate,
    Defaulted,
}

/// One working-capital cycle: the merchant takes principal and must return it by `due_at`.
#[account]
#[derive(InitSpace)]
pub struct Draw {
    pub vault: Pubkey,
    pub index: u64,
    pub principal: u64,
    pub drawn_at: i64,
    pub due_at: i64,
    pub closed_at: i64,
    /// Gross amount the merchant reported returning (principal + gross profit).
    pub returned: u64,
    pub gross_profit: u64,
    /// Bond recovered on liquidation.
    pub recovered: u64,
    /// Share price right after this draw closed, scaled by PRICE_SCALE. Gives the app a price
    /// history straight from accounts, with no transaction-log scraping.
    pub price_after: u64,
    pub status: DrawStatus,
    pub bump: u8,
}

/// One backer's running totals in one vault, so earnings can be shown from on-chain state.
#[account]
#[derive(InitSpace)]
pub struct Position {
    pub vault: Pubkey,
    pub backer: Pubkey,
    pub deposited: u64,
    pub withdrawn: u64,
    pub bump: u8,
}

/// Share price (NAV / supply) scaled by PRICE_SCALE; 1.0 when there are no shares.
pub fn share_price(nav: u64, supply: u64) -> Result<u64> {
    if supply == 0 {
        return Ok(PRICE_SCALE);
    }
    crate::math::mul_div(nav, PRICE_SCALE, supply)
}

// ---------- events (consumed by the app's activity feed and a future indexer) ----------

#[event]
pub struct VaultCreated {
    pub vault: Pubkey,
    pub merchant: Pubkey,
    pub name: String,
    pub bond: u64,
    pub operator_fee_bps: u16,
    pub term_secs: i64,
}

#[event]
pub struct BondToppedUp {
    pub vault: Pubkey,
    pub amount: u64,
    pub new_bond: u64,
}

#[event]
pub struct Deposited {
    pub vault: Pubkey,
    pub backer: Pubkey,
    pub amount: u64,
    pub shares: u64,
    pub nav_after: u64,
    pub supply_after: u64,
}

#[event]
pub struct Withdrawn {
    pub vault: Pubkey,
    pub backer: Pubkey,
    pub amount: u64,
    pub shares: u64,
    pub nav_after: u64,
    pub supply_after: u64,
}

#[event]
pub struct Drawn {
    pub vault: Pubkey,
    pub index: u64,
    pub amount: u64,
    pub due_at: i64,
}

#[event]
pub struct Repaid {
    pub vault: Pubkey,
    pub index: u64,
    pub principal: u64,
    pub gross_profit: u64,
    pub backer_profit: u64,
    pub operator_fee: u64,
    pub protocol_fee: u64,
    pub on_time: bool,
    pub new_tier: u8,
    pub nav_after: u64,
    pub supply: u64,
}

#[event]
pub struct Liquidated {
    pub vault: Pubkey,
    pub index: u64,
    pub outstanding: u64,
    pub recovered: u64,
    pub loss: u64,
    pub nav_after: u64,
    pub supply: u64,
}

#[event]
pub struct StatusChanged {
    pub vault: Pubkey,
    pub status: VaultStatus,
}
