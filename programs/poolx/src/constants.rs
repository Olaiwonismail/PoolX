use anchor_lang::prelude::*;

#[constant]
pub const CONFIG_SEED: &[u8] = b"config";
#[constant]
pub const TEST_USDC_SEED: &[u8] = b"test_usdc";
#[constant]
pub const TREASURY_SEED: &[u8] = b"treasury";
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";
#[constant]
pub const SHARES_SEED: &[u8] = b"shares";
#[constant]
pub const RESERVE_SEED: &[u8] = b"reserve";
#[constant]
pub const BOND_SEED: &[u8] = b"bond";
#[constant]
pub const DRAW_SEED: &[u8] = b"draw";
#[constant]
pub const POSITION_SEED: &[u8] = b"position";
#[constant]
pub const MERCHANT_SEED: &[u8] = b"merchant";

/// Fixed-point scale for share prices stored on-chain (1.0 = 1_000_000_000).
pub const PRICE_SCALE: u64 = 1_000_000_000;

/// USDC and share tokens both use 6 decimals.
pub const USDC_DECIMALS: u8 = 6;
pub const ONE_USDC: u64 = 1_000_000;

pub const BPS_DENOMINATOR: u64 = 10_000;
/// Protocol fee and operator fee caps (share of gross profit).
pub const MAX_PROTOCOL_FEE_BPS: u16 = 2_000;
pub const MAX_OPERATOR_FEE_BPS: u16 = 5_000;

/// Smallest bond a merchant can open a vault with.
pub const MIN_BOND: u64 = 100 * ONE_USDC;
/// Devnet faucet cap per call.
pub const FAUCET_MAX: u64 = 10_000 * ONE_USDC;

/// Draw term bounds. The low bound is short so a demo can show a default live.
pub const MIN_TERM_SECS: i64 = 60;
pub const MAX_TERM_SECS: i64 = 90 * 86_400;
pub const MAX_GRACE_SECS: i64 = 30 * 86_400;

pub const MAX_NAME_LEN: usize = 32;

// Merchant profile field limits (bytes).
pub const MAX_DISPLAY_NAME_LEN: usize = 32;
pub const MAX_EXCHANGE_LEN: usize = 16;
pub const MAX_HANDLE_LEN: usize = 32;
pub const COUNTRY_LEN: usize = 2;
pub const MAX_NOTE_LEN: usize = 64;

pub const MIN_TIER: u8 = 1;
pub const MAX_TIER: u8 = 4;
/// On-time cycles in a row needed to move up one tier.
pub const CYCLES_PER_TIER_UP: u32 = 3;

/// How much a merchant may draw, as a multiple of their bond (in bps).
/// Tier 1 = 3x, tier 2 = 4x, tier 3 = 6x, tier 4 = 8x.
pub fn tier_draw_multiple_bps(tier: u8) -> u64 {
    match tier {
        0 | 1 => 30_000,
        2 => 40_000,
        3 => 60_000,
        _ => 80_000,
    }
}
