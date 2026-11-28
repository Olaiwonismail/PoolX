use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::{constants::*, error::PoolxError, state::Config};

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + Config::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump
    )]
    pub config: Box<Account<'info, Config>>,
    /// Devnet stand-in for USDC, minted by the program's faucet.
    #[account(
        init,
        payer = admin,
        seeds = [TEST_USDC_SEED],
        bump,
        mint::decimals = USDC_DECIMALS,
        mint::authority = config,
    )]
    pub usdc_mint: Box<Account<'info, Mint>>,
    #[account(
        init,
        payer = admin,
        seeds = [TREASURY_SEED],
        bump,
        token::mint = usdc_mint,
        token::authority = config,
    )]
    pub treasury: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_config(
    ctx: Context<InitializeConfig>,
    protocol_fee_bps: u16,
    grace_secs: i64,
) -> Result<()> {
    require!(protocol_fee_bps <= MAX_PROTOCOL_FEE_BPS, PoolxError::FeeTooHigh);
    require!(
        (0..=MAX_GRACE_SECS).contains(&grace_secs),
        PoolxError::InvalidGrace
    );

    let config = &mut ctx.accounts.config;
    config.admin = ctx.accounts.admin.key();
    config.usdc_mint = ctx.accounts.usdc_mint.key();
    config.treasury = ctx.accounts.treasury.key();
    config.protocol_fee_bps = protocol_fee_bps;
    config.grace_secs = grace_secs;
    config.faucet_enabled = true;
    config.vault_count = 0;
    config.bump = ctx.bumps.config;
    config.mint_bump = ctx.bumps.usdc_mint;
    config.treasury_bump = ctx.bumps.treasury;
    Ok(())
}
