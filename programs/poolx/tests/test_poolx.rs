//! End-to-end tests for the PoolX program on LiteSVM.
//! Build the program first (`anchor build`); these load target/deploy/poolx.so.

use {
    anchor_lang::{
        prelude::{Clock, Pubkey},
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    anchor_spl::{associated_token::get_associated_token_address, token::TokenAccount},
    litesvm::LiteSVM,
    poolx::{constants::*, state::*},
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

const USDC: u64 = ONE_USDC;

struct Env {
    svm: LiteSVM,
    admin: Keypair,
    config: Pubkey,
    mint: Pubkey,
    treasury: Pubkey,
}

struct VaultKeys {
    vault: Pubkey,
    share_mint: Pubkey,
    reserve: Pubkey,
    bond_reserve: Pubkey,
}

fn pda(seeds: &[&[u8]]) -> Pubkey {
    Pubkey::find_program_address(seeds, &poolx::id()).0
}

fn vault_keys(merchant: &Pubkey) -> VaultKeys {
    let vault = pda(&[VAULT_SEED, merchant.as_ref()]);
    VaultKeys {
        vault,
        share_mint: pda(&[SHARES_SEED, vault.as_ref()]),
        reserve: pda(&[RESERVE_SEED, vault.as_ref()]),
        bond_reserve: pda(&[BOND_SEED, vault.as_ref()]),
    }
}

fn draw_key(vault: &Pubkey, index: u64) -> Pubkey {
    pda(&[DRAW_SEED, vault.as_ref(), &index.to_le_bytes()])
}

fn position_key(vault: &Pubkey, backer: &Pubkey) -> Pubkey {
    pda(&[POSITION_SEED, vault.as_ref(), backer.as_ref()])
}

fn read<T: AccountDeserialize>(svm: &LiteSVM, key: &Pubkey) -> T {
    let acc = svm.get_account(key).unwrap();
    let mut data: &[u8] = &acc.data;
    T::try_deserialize(&mut data).unwrap()
}

fn send(svm: &mut LiteSVM, ix: Instruction, payer: &Keypair, extra: &[&Keypair]) -> Result<(), String> {
    let blockhash = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&payer.pubkey()), &blockhash);
    let mut signers: Vec<&Keypair> = vec![payer];
    signers.extend_from_slice(extra);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &signers).unwrap();
    let res = svm.send_transaction(tx).map(|_| ()).map_err(|e| format!("{:?}", e.meta.logs));
    svm.expire_blockhash();
    res
}

fn ix<A: ToAccountMetas, D: InstructionData>(accounts: A, data: D) -> Instruction {
    Instruction::new_with_bytes(poolx::id(), &data.data(), accounts.to_account_metas(None))
}

fn balance(svm: &LiteSVM, account: &Pubkey) -> u64 {
    let acc = svm.get_account(account).expect("token account missing");
    let mut data: &[u8] = &acc.data;
    TokenAccount::try_deserialize(&mut data).unwrap().amount
}

fn read_vault(svm: &LiteSVM, vault: &Pubkey) -> Vault {
    let acc = svm.get_account(vault).unwrap();
    let mut data: &[u8] = &acc.data;
    Vault::try_deserialize(&mut data).unwrap()
}

fn warp(svm: &mut LiteSVM, secs: i64) {
    let mut clock: Clock = svm.get_sysvar();
    clock.unix_timestamp += secs;
    svm.set_sysvar(&clock);
}

fn setup(grace_secs: i64) -> Env {
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/poolx.so"));
    svm.add_program(poolx::id(), bytes).unwrap();
    let admin = Keypair::new();
    svm.airdrop(&admin.pubkey(), 10_000_000_000).unwrap();

    let config = pda(&[CONFIG_SEED]);
    let mint = pda(&[TEST_USDC_SEED]);
    let treasury = pda(&[TREASURY_SEED]);
    send(
        &mut svm,
        ix(
            poolx::accounts::InitializeConfig {
                admin: admin.pubkey(),
                config,
                usdc_mint: mint,
                treasury,
                token_program: anchor_spl::token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::InitializeConfig { protocol_fee_bps: 1_000, grace_secs },
        ),
        &admin,
        &[],
    )
    .expect("initialize_config");
    Env { svm, admin, config, mint, treasury }
}

fn new_user(env: &mut Env, usdc: u64) -> Keypair {
    let user = Keypair::new();
    env.svm.airdrop(&user.pubkey(), 5_000_000_000).unwrap();
    if usdc > 0 {
        faucet(env, &user, usdc).expect("faucet");
    }
    user
}

fn faucet(env: &mut Env, user: &Keypair, amount: u64) -> Result<(), String> {
    let user_usdc = get_associated_token_address(&user.pubkey(), &env.mint);
    send(
        &mut env.svm,
        ix(
            poolx::accounts::Faucet {
                user: user.pubkey(),
                config: env.config,
                usdc_mint: env.mint,
                user_usdc,
                token_program: anchor_spl::token::ID,
                associated_token_program: anchor_spl::associated_token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::Faucet { amount },
        ),
        user,
        &[],
    )
}

fn usdc_ata(env: &Env, owner: &Pubkey) -> Pubkey {
    get_associated_token_address(owner, &env.mint)
}

fn profile_key(authority: &Pubkey) -> Pubkey {
    pda(&[MERCHANT_SEED, authority.as_ref()])
}

fn details(handle: &str) -> MerchantDetails {
    MerchantDetails {
        display_name: "Lagos Desk".to_string(),
        exchange: "Bybit".to_string(),
        exchange_handle: handle.to_string(),
        country: "NG".to_string(),
        monthly_volume: 250_000 * USDC,
        years_trading: 3,
        docs_hash: [7u8; 32],
    }
}

fn register(env: &mut Env, merchant: &Keypair, d: MerchantDetails) -> Result<(), String> {
    send(
        &mut env.svm,
        ix(
            poolx::accounts::RegisterMerchant {
                authority: merchant.pubkey(),
                profile: profile_key(&merchant.pubkey()),
                system_program: system_program::ID,
            },
            poolx::instruction::RegisterMerchant { details: d },
        ),
        merchant,
        &[],
    )
}

fn update_profile(env: &mut Env, merchant: &Keypair, d: MerchantDetails) -> Result<(), String> {
    send(
        &mut env.svm,
        ix(
            poolx::accounts::UpdateMerchant {
                authority: merchant.pubkey(),
                profile: profile_key(&merchant.pubkey()),
            },
            poolx::instruction::UpdateMerchant { details: d },
        ),
        merchant,
        &[],
    )
}

fn review_as(env: &mut Env, reviewer: &Keypair, merchant: &Pubkey, status: MerchantStatus, note: &str) -> Result<(), String> {
    send(
        &mut env.svm,
        ix(
            poolx::accounts::ReviewMerchant {
                admin: reviewer.pubkey(),
                config: env.config,
                profile: profile_key(merchant),
            },
            poolx::instruction::ReviewMerchant { status, note: note.to_string() },
        ),
        reviewer,
        &[],
    )
}

fn review(env: &mut Env, merchant: &Pubkey, status: MerchantStatus) -> Result<(), String> {
    let admin = env.admin.insecure_clone();
    review_as(env, &admin, merchant, status, "")
}

fn read_profile(svm: &LiteSVM, merchant: &Pubkey) -> MerchantProfile {
    read(svm, &profile_key(merchant))
}

fn try_create_vault(env: &mut Env, merchant: &Keypair, bond: u64, fee_bps: u16, term: i64) -> Result<VaultKeys, String> {
    let k = vault_keys(&merchant.pubkey());
    let merchant_usdc = usdc_ata(env, &merchant.pubkey());
    send(
        &mut env.svm,
        ix(
            poolx::accounts::CreateVault {
                merchant: merchant.pubkey(),
                config: env.config,
                profile: profile_key(&merchant.pubkey()),
                vault: k.vault,
                share_mint: k.share_mint,
                reserve: k.reserve,
                bond_reserve: k.bond_reserve,
                usdc_mint: env.mint,
                merchant_usdc,
                token_program: anchor_spl::token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::CreateVault {
                name: "Lagos Desk".to_string(),
                operator_fee_bps: fee_bps,
                term_secs: term,
                bond_amount: bond,
            },
        ),
        merchant,
        &[],
    )?;
    Ok(k)
}

/// Register, get verified, and open a vault: the normal onboarding path.
fn create_vault(env: &mut Env, merchant: &Keypair, bond: u64, fee_bps: u16, term: i64) -> VaultKeys {
    if env.svm.get_account(&profile_key(&merchant.pubkey())).is_none() {
        register(env, merchant, details("lagos_desk")).expect("register");
        review(env, &merchant.pubkey(), MerchantStatus::Verified).expect("verify");
    }
    try_create_vault(env, merchant, bond, fee_bps, term).expect("create_vault")
}

fn deposit(env: &mut Env, backer: &Keypair, k: &VaultKeys, amount: u64) -> Result<(), String> {
    let backer_usdc = usdc_ata(env, &backer.pubkey());
    let backer_shares = get_associated_token_address(&backer.pubkey(), &k.share_mint);
    send(
        &mut env.svm,
        ix(
            poolx::accounts::Deposit {
                backer: backer.pubkey(),
                vault: k.vault,
                share_mint: k.share_mint,
                reserve: k.reserve,
                backer_usdc,
                backer_shares,
                position: position_key(&k.vault, &backer.pubkey()),
                token_program: anchor_spl::token::ID,
                associated_token_program: anchor_spl::associated_token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::Deposit { amount },
        ),
        backer,
        &[],
    )
}

fn withdraw(env: &mut Env, backer: &Keypair, k: &VaultKeys, shares: u64) -> Result<(), String> {
    let backer_usdc = usdc_ata(env, &backer.pubkey());
    let backer_shares = get_associated_token_address(&backer.pubkey(), &k.share_mint);
    send(
        &mut env.svm,
        ix(
            poolx::accounts::Withdraw {
                backer: backer.pubkey(),
                vault: k.vault,
                share_mint: k.share_mint,
                reserve: k.reserve,
                backer_usdc,
                backer_shares,
                position: position_key(&k.vault, &backer.pubkey()),
                token_program: anchor_spl::token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::Withdraw { shares },
        ),
        backer,
        &[],
    )
}

fn draw_to(env: &mut Env, merchant: &Keypair, k: &VaultKeys, amount: u64, payout: Pubkey) -> Result<(), String> {
    let index = read_vault(&env.svm, &k.vault).draw_count;
    send(
        &mut env.svm,
        ix(
            poolx::accounts::DrawCapital {
                merchant: merchant.pubkey(),
                vault: k.vault,
                profile: profile_key(&merchant.pubkey()),
                draw: draw_key(&k.vault, index),
                reserve: k.reserve,
                payout,
                token_program: anchor_spl::token::ID,
                system_program: system_program::ID,
            },
            poolx::instruction::Draw { amount },
        ),
        merchant,
        &[],
    )
}

fn draw(env: &mut Env, merchant: &Keypair, k: &VaultKeys, amount: u64) -> Result<(), String> {
    let payout = usdc_ata(env, &merchant.pubkey());
    draw_to(env, merchant, k, amount, payout)
}

fn repay(env: &mut Env, merchant: &Keypair, k: &VaultKeys, gross: u64) -> Result<(), String> {
    repay_with(env, merchant, k, gross, TradeReport { trades: 12, volume: 0 })
}

fn repay_with(env: &mut Env, merchant: &Keypair, k: &VaultKeys, gross: u64, report: TradeReport) -> Result<(), String> {
    let index = read_vault(&env.svm, &k.vault).draw_count - 1;
    let merchant_usdc = usdc_ata(env, &merchant.pubkey());
    send(
        &mut env.svm,
        ix(
            poolx::accounts::Repay {
                merchant: merchant.pubkey(),
                config: env.config,
                vault: k.vault,
                draw: draw_key(&k.vault, index),
                share_mint: k.share_mint,
                reserve: k.reserve,
                treasury: env.treasury,
                merchant_usdc,
                token_program: anchor_spl::token::ID,
            },
            poolx::instruction::Repay { gross_returned: gross, report },
        ),
        merchant,
        &[],
    )
}

fn liquidate(env: &mut Env, keeper: &Keypair, k: &VaultKeys) -> Result<(), String> {
    let index = read_vault(&env.svm, &k.vault).draw_count - 1;
    send(
        &mut env.svm,
        ix(
            poolx::accounts::Liquidate {
                keeper: keeper.pubkey(),
                config: env.config,
                vault: k.vault,
                draw: draw_key(&k.vault, index),
                share_mint: k.share_mint,
                reserve: k.reserve,
                bond_reserve: k.bond_reserve,
                token_program: anchor_spl::token::ID,
            },
            poolx::instruction::Liquidate {},
        ),
        keeper,
        &[],
    )
}

#[test]
fn full_cycle_splits_profit_and_raises_share_price() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let b = new_user(&mut env, 10_000 * USDC);

    // Merchant bonds $1,000 and keeps 30% of profit as the operator fee.
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 7 * 86_400);
    assert_eq!(balance(&env.svm, &k.bond_reserve), 1_000 * USDC);

    deposit(&mut env, &a, &k, 4_000 * USDC).unwrap();
    deposit(&mut env, &b, &k, 5_000 * USDC).unwrap();
    assert_eq!(balance(&env.svm, &k.reserve), 9_000 * USDC);

    // Tier 1 = 3x bond.
    draw(&mut env, &merchant, &k, 3_000 * USDC).unwrap();
    assert_eq!(balance(&env.svm, &k.reserve), 6_000 * USDC);
    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.outstanding_principal, 3_000 * USDC);
    assert!(v.open_draw);

    // $500 gross profit: 10% protocol ($50), 30% operator ($150), $300 to backers.
    let merchant_before = balance(&env.svm, &usdc_ata(&env, &merchant.pubkey()));
    repay(&mut env, &merchant, &k, 3_500 * USDC).unwrap();
    let merchant_after = balance(&env.svm, &usdc_ata(&env, &merchant.pubkey()));
    assert_eq!(merchant_before - merchant_after, 3_350 * USDC); // keeps the $150 fee
    assert_eq!(balance(&env.svm, &k.reserve), 9_300 * USDC);
    assert_eq!(balance(&env.svm, &env.treasury), 50 * USDC);

    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.outstanding_principal, 0);
    assert_eq!(v.total_backer_profit, 300 * USDC);
    assert_eq!(v.total_operator_fees, 150 * USDC);
    assert_eq!(v.cycles_completed, 1);
    assert_eq!(v.on_time_cycles, 1);

    // The closed draw records the new share price: 9,300 / 9,000 = 1.0333...
    let d: Draw = read(&env.svm, &draw_key(&k.vault, 0));
    assert_eq!(d.price_after, 1_033_333_333);
    let pos: Position = read(&env.svm, &position_key(&k.vault, &a.pubkey()));
    assert_eq!(pos.deposited, 4_000 * USDC);

    // A owned 4/9 of the pool, so gets 4/9 of $300 on top of principal.
    let a_shares = balance(&env.svm, &get_associated_token_address(&a.pubkey(), &k.share_mint));
    assert_eq!(a_shares, 4_000 * USDC);
    let a_before = balance(&env.svm, &usdc_ata(&env, &a.pubkey()));
    withdraw(&mut env, &a, &k, a_shares).unwrap();
    let a_gain = balance(&env.svm, &usdc_ata(&env, &a.pubkey())) - a_before;
    assert_eq!(a_gain, 4_133_333_333); // $4,133.33
    let pos: Position = read(&env.svm, &position_key(&k.vault, &a.pubkey()));
    assert_eq!(pos.withdrawn, 4_133_333_333);
}

#[test]
fn draws_respect_credit_limit_and_one_at_a_time() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();

    assert!(draw(&mut env, &merchant, &k, 3_000 * USDC + 1).is_err(), "above 3x bond");
    draw(&mut env, &merchant, &k, 2_000 * USDC).unwrap();
    assert!(draw(&mut env, &merchant, &k, 100 * USDC).is_err(), "second open draw");
}

#[test]
fn draws_can_only_go_to_the_whitelisted_payout() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 5_000 * USDC).unwrap();

    let other = usdc_ata(&env, &a.pubkey());
    assert!(draw_to(&mut env, &merchant, &k, 1_000 * USDC, other).is_err());
}

#[test]
fn only_idle_funds_can_be_withdrawn() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 4_000 * USDC).unwrap();
    draw(&mut env, &merchant, &k, 3_000 * USDC).unwrap();

    // $1,000 idle, $3,000 out with the merchant.
    assert!(withdraw(&mut env, &a, &k, 4_000 * USDC).is_err());
    withdraw(&mut env, &a, &k, 1_000 * USDC).unwrap();
    assert_eq!(balance(&env.svm, &k.reserve), 0);
}

#[test]
fn overdue_draw_liquidates_bond_to_backers() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let keeper = new_user(&mut env, 0);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 120);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();
    draw(&mut env, &merchant, &k, 3_000 * USDC).unwrap();

    assert!(liquidate(&mut env, &keeper, &k).is_err(), "not overdue yet");
    warp(&mut env.svm, 120 + 30);
    assert!(liquidate(&mut env, &keeper, &k).is_err(), "still inside grace");
    warp(&mut env.svm, 60);
    liquidate(&mut env, &keeper, &k).unwrap();

    // $6,000 idle + $1,000 bond recovered; $2,000 written off.
    assert_eq!(balance(&env.svm, &k.reserve), 7_000 * USDC);
    assert_eq!(balance(&env.svm, &k.bond_reserve), 0);
    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.status, VaultStatus::Defaulted);
    assert_eq!(v.total_losses, 2_000 * USDC);
    assert_eq!(v.defaults, 1);
    // 7,000 / 9,000 shares = 0.7777...
    let d: Draw = read(&env.svm, &draw_key(&k.vault, 0));
    assert_eq!(d.price_after, 777_777_777);

    // No new money into a defaulted vault, but backers can exit with what is left.
    let b = new_user(&mut env, 1_000 * USDC);
    assert!(deposit(&mut env, &b, &k, 100 * USDC).is_err());
    let a_before = balance(&env.svm, &usdc_ata(&env, &a.pubkey()));
    withdraw(&mut env, &a, &k, 9_000 * USDC).unwrap();
    assert_eq!(balance(&env.svm, &usdc_ata(&env, &a.pubkey())) - a_before, 7_000 * USDC);
}

#[test]
fn three_on_time_cycles_raise_the_tier() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();

    for _ in 0..3 {
        draw(&mut env, &merchant, &k, 3_000 * USDC).unwrap();
        repay(&mut env, &merchant, &k, 3_100 * USDC).unwrap();
    }
    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.tier, 2);
    // Tier 2 = 4x bond.
    draw(&mut env, &merchant, &k, 4_000 * USDC).unwrap();
}

#[test]
fn late_repay_drops_the_tier_and_repay_must_cover_principal() {
    let mut env = setup(600);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 120);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();
    draw(&mut env, &merchant, &k, 2_000 * USDC).unwrap();

    assert!(repay(&mut env, &merchant, &k, 1_999 * USDC).is_err());
    warp(&mut env.svm, 300);
    repay(&mut env, &merchant, &k, 2_000 * USDC).unwrap();
    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.late_cycles, 1);
    assert_eq!(v.tier, 1);
}

#[test]
fn faucet_is_capped_and_admin_can_disable_it() {
    let mut env = setup(60);
    let user = new_user(&mut env, 0);
    assert!(faucet(&mut env, &user, FAUCET_MAX + 1).is_err());
    faucet(&mut env, &user, FAUCET_MAX).unwrap();

    let admin = env.admin.insecure_clone();
    send(
        &mut env.svm,
        ix(
            poolx::accounts::SetFaucet { admin: admin.pubkey(), config: env.config },
            poolx::instruction::SetFaucet { enabled: false },
        ),
        &admin,
        &[],
    )
    .unwrap();
    assert!(faucet(&mut env, &user, 1).is_err());
}

#[test]
fn vault_needs_a_verified_profile() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);

    // No profile at all.
    assert!(try_create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600).is_err());

    // Bad details are refused up front.
    let mut bad = details("desk");
    bad.country = "ng".to_string();
    assert!(register(&mut env, &merchant, bad).is_err(), "lower-case country");
    let mut bad = details("desk");
    bad.docs_hash = [0u8; 32];
    assert!(register(&mut env, &merchant, bad).is_err(), "missing documents");

    register(&mut env, &merchant, details("desk")).unwrap();
    let p = read_profile(&env.svm, &merchant.pubkey());
    assert_eq!(p.status, MerchantStatus::Pending);
    assert_eq!(p.exchange, "Bybit");
    assert!(try_create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600).is_err(), "still pending");

    // Only the admin reviews, and a review can't set Pending.
    let stranger = new_user(&mut env, 0);
    assert!(review_as(&mut env, &stranger, &merchant.pubkey(), MerchantStatus::Verified, "").is_err());
    assert!(review(&mut env, &merchant.pubkey(), MerchantStatus::Pending).is_err());

    review(&mut env, &merchant.pubkey(), MerchantStatus::Verified).unwrap();
    let k = try_create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600).unwrap();
    let p = read_profile(&env.svm, &merchant.pubkey());
    assert_eq!(p.vault, k.vault);
    assert_eq!(read_vault(&env.svm, &k.vault).profile, profile_key(&merchant.pubkey()));
}

#[test]
fn rejected_merchant_can_fix_and_resubmit() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    register(&mut env, &merchant, details("desk")).unwrap();
    let admin = env.admin.insecure_clone();
    review_as(&mut env, &admin, &merchant.pubkey(), MerchantStatus::Rejected, "Handle not found on Bybit").unwrap();
    let p = read_profile(&env.svm, &merchant.pubkey());
    assert_eq!(p.status, MerchantStatus::Rejected);
    assert_eq!(p.review_note, "Handle not found on Bybit");
    assert!(try_create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600).is_err());

    update_profile(&mut env, &merchant, details("desk_ng")).unwrap();
    let p = read_profile(&env.svm, &merchant.pubkey());
    assert_eq!(p.status, MerchantStatus::Pending);
    assert_eq!(p.review_note, "");
    review(&mut env, &merchant.pubkey(), MerchantStatus::Verified).unwrap();
    try_create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600).unwrap();
}

#[test]
fn editing_or_suspension_stops_new_draws() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();

    // Swapping the exchange account sends the profile back to review: no draws meanwhile.
    update_profile(&mut env, &merchant, details("someone_else")).unwrap();
    assert!(draw(&mut env, &merchant, &k, 1_000 * USDC).is_err());
    review(&mut env, &merchant.pubkey(), MerchantStatus::Verified).unwrap();
    draw(&mut env, &merchant, &k, 1_000 * USDC).unwrap();

    // Suspended mid-cycle: the open draw can still be repaid, but nothing new goes out.
    review(&mut env, &merchant.pubkey(), MerchantStatus::Suspended).unwrap();
    repay(&mut env, &merchant, &k, 1_050 * USDC).unwrap();
    assert!(draw(&mut env, &merchant, &k, 1_000 * USDC).is_err());
    assert!(update_profile(&mut env, &merchant, details("desk")).is_err(), "can't edit out of a suspension");
}

#[test]
fn repayment_records_the_trade_report() {
    let mut env = setup(60);
    let merchant = new_user(&mut env, 10_000 * USDC);
    let a = new_user(&mut env, 10_000 * USDC);
    let k = create_vault(&mut env, &merchant, 1_000 * USDC, 3_000, 3_600);
    deposit(&mut env, &a, &k, 9_000 * USDC).unwrap();
    draw(&mut env, &merchant, &k, 3_000 * USDC).unwrap();

    // Profit with no trades behind it is refused.
    let none = TradeReport { trades: 0, volume: 0 };
    assert!(repay_with(&mut env, &merchant, &k, 3_100 * USDC, none).is_err());

    let report = TradeReport { trades: 46, volume: 11_800 * USDC };
    repay_with(&mut env, &merchant, &k, 3_100 * USDC, report).unwrap();
    let d: Draw = read(&env.svm, &draw_key(&k.vault, 0));
    assert_eq!(d.trades, 46);
    assert_eq!(d.volume, 11_800 * USDC);
    let v = read_vault(&env.svm, &k.vault);
    assert_eq!(v.total_trades, 46);
    assert_eq!(v.total_volume, 11_800 * USDC);

    // Returning principal only (no profit) needs no trades.
    draw(&mut env, &merchant, &k, 1_000 * USDC).unwrap();
    repay_with(&mut env, &merchant, &k, 1_000 * USDC, none).unwrap();
}
