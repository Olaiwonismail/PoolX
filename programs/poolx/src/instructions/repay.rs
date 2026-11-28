use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::{
    constants::*,
    error::PoolxError,
    math,
    state::{Config, Draw, DrawStatus, Repaid, TradeReport, Vault},
};

#[derive(Accounts)]
pub struct Repay<'info> {
    pub merchant: Signer<'info>,
    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = treasury)]
    pub config: Box<Account<'info, Config>>,
    #[account(
        mut,
        seeds = [VAULT_SEED, merchant.key().as_ref()],
        bump = vault.bump,
        has_one = merchant,
        has_one = reserve,
        has_one = share_mint,
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, has_one = vault)]
    pub draw: Box<Account<'info, Draw>>,
    pub share_mint: Box<Account<'info, Mint>>,
    #[account(mut)]
    pub reserve: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub treasury: Box<Account<'info, TokenAccount>>,
    #[account(mut, token::authority = merchant, token::mint = reserve.mint)]
    pub merchant_usdc: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

/// `gross_returned` is principal plus everything the capital earned this cycle, and `report`
/// says how it was earned (completed P2P trades and USDC volume).
/// The merchant keeps their operator fee; the program pulls principal + backer profit into
/// the reserve (raising the share price) and the protocol fee into the treasury.
pub fn handle_repay(ctx: Context<Repay>, gross_returned: u64, report: TradeReport) -> Result<()> {
    let draw = &ctx.accounts.draw;
    require!(draw.status == DrawStatus::Open, PoolxError::DrawNotOpen);
    require!(gross_returned >= draw.principal, PoolxError::RepayBelowPrincipal);

    let principal = draw.principal;
    let gross_profit = math::sub(gross_returned, principal)?;
    require!(gross_profit == 0 || report.trades > 0, PoolxError::NoTradesReported);
    let protocol_fee = math::bps_of(gross_profit, ctx.accounts.config.protocol_fee_bps)?;
    let operator_fee = math::bps_of(gross_profit, ctx.accounts.vault.operator_fee_bps)?;
    let backer_profit = math::sub(math::sub(gross_profit, protocol_fee)?, operator_fee)?;
    let to_reserve = math::add(principal, backer_profit)?;

    let token_program = ctx.accounts.token_program.key();
    token::transfer(
        CpiContext::new(
            token_program,
            Transfer {
                from: ctx.accounts.merchant_usdc.to_account_info(),
                to: ctx.accounts.reserve.to_account_info(),
                authority: ctx.accounts.merchant.to_account_info(),
            },
        ),
        to_reserve,
    )?;
    if protocol_fee > 0 {
        token::transfer(
            CpiContext::new(
                token_program,
                Transfer {
                    from: ctx.accounts.merchant_usdc.to_account_info(),
                    to: ctx.accounts.treasury.to_account_info(),
                    authority: ctx.accounts.merchant.to_account_info(),
                },
            ),
            protocol_fee,
        )?;
    }

    let now = Clock::get()?.unix_timestamp;
    let on_time = now <= ctx.accounts.draw.due_at;
    // Principal moves from "out" back to idle, plus the backers' profit.
    let idle_after = math::add(ctx.accounts.reserve.amount, to_reserve)?;
    let supply = ctx.accounts.share_mint.supply;

    let draw = &mut ctx.accounts.draw;
    draw.returned = gross_returned;
    draw.gross_profit = gross_profit;
    draw.trades = report.trades;
    draw.volume = report.volume;
    draw.closed_at = now;
    draw.price_after = crate::state::share_price(idle_after, supply)?;
    draw.status = if on_time { DrawStatus::Repaid } else { DrawStatus::RepaidLate };

    let vault = &mut ctx.accounts.vault;
    vault.outstanding_principal = 0;
    vault.open_draw = false;
    vault.cycles_completed = vault.cycles_completed.saturating_add(1);
    vault.total_backer_profit = math::add(vault.total_backer_profit, backer_profit)?;
    vault.total_operator_fees = math::add(vault.total_operator_fees, operator_fee)?;
    vault.total_protocol_fees = math::add(vault.total_protocol_fees, protocol_fee)?;
    vault.total_trades = vault.total_trades.saturating_add(report.trades as u64);
    vault.total_volume = vault.total_volume.saturating_add(report.volume);

    // Track record drives the credit limit: three on-time cycles in a row earn a tier,
    // a late repayment costs one.
    if on_time {
        vault.on_time_cycles = vault.on_time_cycles.saturating_add(1);
        vault.on_time_streak = vault.on_time_streak.saturating_add(1);
        if vault.on_time_streak >= CYCLES_PER_TIER_UP && vault.tier < MAX_TIER {
            vault.tier += 1;
            vault.on_time_streak = 0;
        }
    } else {
        vault.late_cycles = vault.late_cycles.saturating_add(1);
        vault.on_time_streak = 0;
        vault.tier = vault.tier.saturating_sub(1).max(MIN_TIER);
    }

    emit!(Repaid {
        vault: vault.key(),
        index: draw.index,
        principal,
        gross_profit,
        backer_profit,
        operator_fee,
        protocol_fee,
        trades: report.trades,
        volume: report.volume,
        on_time,
        new_tier: vault.tier,
        nav_after: idle_after,
        supply,
    });
    Ok(())
}
