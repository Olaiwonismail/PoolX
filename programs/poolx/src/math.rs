use anchor_lang::prelude::*;

use crate::{constants::BPS_DENOMINATOR, error::PoolxError};

/// a * b / c in u128, rounded down.
pub fn mul_div(a: u64, b: u64, c: u64) -> Result<u64> {
    require!(c > 0, PoolxError::MathOverflow);
    let v = (a as u128)
        .checked_mul(b as u128)
        .ok_or_else(|| error!(PoolxError::MathOverflow))?
        / c as u128;
    u64::try_from(v).map_err(|_| error!(PoolxError::MathOverflow))
}

pub fn bps_of(amount: u64, bps: u16) -> Result<u64> {
    mul_div(amount, bps as u64, BPS_DENOMINATOR)
}

/// Shares to mint for a deposit. The first deposit mints 1 share per base unit.
pub fn shares_for_deposit(amount: u64, supply: u64, nav: u64) -> Result<u64> {
    if supply == 0 || nav == 0 {
        Ok(amount)
    } else {
        mul_div(amount, supply, nav)
    }
}

/// USDC owed for burning shares, rounded down so the vault never pays out more than it holds.
pub fn amount_for_shares(shares: u64, supply: u64, nav: u64) -> Result<u64> {
    require!(supply > 0, PoolxError::MathOverflow);
    mul_div(shares, nav, supply)
}

pub fn add(a: u64, b: u64) -> Result<u64> {
    a.checked_add(b).ok_or_else(|| error!(PoolxError::MathOverflow))
}

pub fn sub(a: u64, b: u64) -> Result<u64> {
    a.checked_sub(b).ok_or_else(|| error!(PoolxError::MathOverflow))
}
