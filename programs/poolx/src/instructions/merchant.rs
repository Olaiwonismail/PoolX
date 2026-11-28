use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::PoolxError,
    state::{Config, MerchantDetails, MerchantProfile, MerchantReviewed, MerchantStatus, MerchantSubmitted},
};

/// Step 1 of onboarding: a merchant submits who they are and where they trade.
/// The profile starts Pending; a vault can only be opened once the risk team verifies it.
#[derive(Accounts)]
pub struct RegisterMerchant<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + MerchantProfile::INIT_SPACE,
        seeds = [MERCHANT_SEED, authority.key().as_ref()],
        bump
    )]
    pub profile: Box<Account<'info, MerchantProfile>>,
    pub system_program: Program<'info, System>,
}

pub fn handle_register_merchant(ctx: Context<RegisterMerchant>, details: MerchantDetails) -> Result<()> {
    details.validate()?;
    let now = Clock::get()?.unix_timestamp;
    let profile = &mut ctx.accounts.profile;
    profile.authority = ctx.accounts.authority.key();
    profile.apply(details);
    profile.status = MerchantStatus::Pending;
    profile.submitted_at = now;
    profile.bump = ctx.bumps.profile;
    emit!(MerchantSubmitted {
        profile: profile.key(),
        authority: profile.authority,
        resubmission: false,
    });
    Ok(())
}

/// Change submitted details. Any edit sends the profile back to Pending for a fresh review,
/// so a verified merchant cannot quietly swap their exchange account or documents.
#[derive(Accounts)]
pub struct UpdateMerchant<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [MERCHANT_SEED, authority.key().as_ref()],
        bump = profile.bump,
        has_one = authority,
    )]
    pub profile: Box<Account<'info, MerchantProfile>>,
}

pub fn handle_update_merchant(ctx: Context<UpdateMerchant>, details: MerchantDetails) -> Result<()> {
    details.validate()?;
    let profile = &mut ctx.accounts.profile;
    require!(profile.status != MerchantStatus::Suspended, PoolxError::MerchantSuspended);
    profile.apply(details);
    profile.status = MerchantStatus::Pending;
    profile.submitted_at = Clock::get()?.unix_timestamp;
    profile.review_note = String::new();
    emit!(MerchantSubmitted {
        profile: profile.key(),
        authority: profile.authority,
        resubmission: true,
    });
    Ok(())
}

/// Risk-team decision on a profile. Suspending a verified merchant blocks their new draws
/// immediately; an open draw can still be repaid.
#[derive(Accounts)]
pub struct ReviewMerchant<'info> {
    pub admin: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ PoolxError::Unauthorized,
    )]
    pub config: Box<Account<'info, Config>>,
    #[account(mut, seeds = [MERCHANT_SEED, profile.authority.as_ref()], bump = profile.bump)]
    pub profile: Box<Account<'info, MerchantProfile>>,
}

pub fn handle_review_merchant(ctx: Context<ReviewMerchant>, status: MerchantStatus, note: String) -> Result<()> {
    require!(status != MerchantStatus::Pending, PoolxError::InvalidReview);
    require!(note.len() <= MAX_NOTE_LEN, PoolxError::NoteTooLong);
    let profile = &mut ctx.accounts.profile;
    profile.status = status;
    profile.review_note = note;
    profile.reviewed_at = Clock::get()?.unix_timestamp;
    profile.reviewer = ctx.accounts.admin.key();
    emit!(MerchantReviewed {
        profile: profile.key(),
        status,
        reviewer: profile.reviewer,
    });
    Ok(())
}
