use anchor_lang::prelude::*;

#[error_code]
pub enum PoolxError {
    #[msg("Arithmetic overflow")]
    MathOverflow,
    #[msg("Amount must be greater than zero")]
    ZeroAmount,
    #[msg("Fee is above the allowed maximum")]
    FeeTooHigh,
    #[msg("Term is outside the allowed range")]
    InvalidTerm,
    #[msg("Grace period is outside the allowed range")]
    InvalidGrace,
    #[msg("Vault name must be 1-32 bytes")]
    InvalidName,
    #[msg("Bond is below the minimum")]
    BondTooSmall,
    #[msg("Vault is not active")]
    VaultNotActive,
    #[msg("Vault has defaulted")]
    VaultDefaulted,
    #[msg("Deposit too small to mint any shares")]
    DepositTooSmall,
    #[msg("Not enough idle funds in the vault for this request")]
    InsufficientIdle,
    #[msg("Merchant already has an open draw")]
    DrawAlreadyOpen,
    #[msg("Draw is above the merchant's credit limit")]
    AboveCreditLimit,
    #[msg("Draw is not open")]
    DrawNotOpen,
    #[msg("Repayment must cover at least the principal")]
    RepayBelowPrincipal,
    #[msg("Draw is not past its due date plus grace period")]
    NotYetLiquidatable,
    #[msg("Payout account does not match the vault's whitelisted account")]
    PayoutMismatch,
    #[msg("Faucet is disabled")]
    FaucetDisabled,
    #[msg("Faucet amount is above the per-call cap")]
    FaucetCapExceeded,
    #[msg("Status can only be set to Active or Frozen")]
    InvalidStatus,
    #[msg("Only the protocol admin can do this")]
    Unauthorized,
    #[msg("Merchant details are missing or too long")]
    InvalidProfile,
    #[msg("Country must be a two-letter code like NG")]
    InvalidCountry,
    #[msg("Merchant profile is not verified")]
    MerchantNotVerified,
    #[msg("Merchant profile is suspended")]
    MerchantSuspended,
    #[msg("A review must set Verified, Rejected or Suspended")]
    InvalidReview,
    #[msg("Review note is too long")]
    NoteTooLong,
    #[msg("A profitable cycle must report at least one trade")]
    NoTradesReported,
}
