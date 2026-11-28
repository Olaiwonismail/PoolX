# PoolX

**Community-backed liquidity for P2P crypto merchants, on Solana.**

Today, liquidity on P2P exchange desks (Binance P2P, Bybit P2P and others) is dominated by a few merchants with large balances. PoolX lets ordinary people pool USDC behind verified merchants and share the profit their capital earns, with the rules that protect backers enforced on-chain.

Built for the **Dev3pack Global Hackathon** (27–29 Nov 2026). Runs on **Solana devnet** with test USDC. No real money.

## Demo

[![PoolX demo film: click to watch](docs/media/poolx-demo-poster.jpg)](docs/media/poolx-demo-film.mp4)

- **[3-minute demo film](docs/media/poolx-demo-film.mp4):** the problem, how PoolX works, the live app on devnet, and who it helps (2:58, AI voiceover).
- **[App walkthrough](docs/media/poolx-app-walkthrough.mp4)** (about 1 minute): connect a wallet, browse vaults, inspect a vault's bond, deposit USDC, see shares and draw history. A real devnet run.
- **Devnet program:** [`DYhBUjcLnnwyMQYxPh9EjnXPQRg96yVdDeAw2db9CGEc`](https://explorer.solana.com/address/DYhBUjcLnnwyMQYxPh9EjnXPQRg96yVdDeAw2db9CGEc?cluster=devnet)

## How it works

| Step | What happens | Enforced by |
|---|---|---|
| **1. Register** | A merchant submits a profile: desk name, exchange, merchant handle there, country, monthly P2P volume, years trading, and the **SHA-256 fingerprint** of their verification documents (the files stay off-chain). It starts **Pending**. | Program |
| **Get verified** | The risk team (the config admin; a multisig in production) marks the profile **Verified** or **Rejected** with a note. Editing a profile sends it back to review; a verified merchant can be **Suspended**. | Program + risk team |
| **2. Open a vault** | Only a verified merchant can open a vault. They post a **bond** in USDC. It sits in a program-owned account and can never be drawn. | Program |
| **3. Back it** | Backers deposit USDC and receive vault **shares** (SPL tokens), priced at NAV ÷ supply. | Program |
| **4. Draw** | The merchant draws working capital, up to a tier multiple of their bond (tier 1 = 3×, then 4×, 6×, 8×), one draw at a time, only to their whitelisted payout account, and only while their profile is verified. | Program |
| **Trade** | The merchant runs P2P trades off-chain. | Merchant |
| **5. Repay** | The merchant returns principal + profit and **reports the cycle's trading**: completed trades and USDC volume, stored on the draw. A profitable cycle must report at least one trade. The program splits the profit: protocol fee → treasury, operator fee → merchant, the rest stays in the vault. | Program |
| **6. Share value** | NAV = idle funds + principal out. Profit raises it, so **every share is worth more**; the share price after each draw is stored on-chain. | Program |
| **Earn a track record** | Three on-time repayments in a row raise the merchant's tier and limit; a late one drops it. | Program |
| **Default** | If a draw is unpaid past its due date + grace period, **anyone** can call `liquidate`: the bond moves to backers and the loss is written off in the share price. No admin needed. | Program |

Example from the tests: bond $1,000; backers A $4,000 and B $5,000; the merchant draws $3,000 and returns $3,500. Of the $500 profit, $50 (10%) goes to the protocol, $150 (30%) to the merchant, and $300 to backers. The share price goes 1.0000 → 1.0333, and A exits with $4,133.33.

## What's in the repo

```
programs/poolx/          Anchor 1.2.2 program (Rust)
  src/instructions/      initialize_config, faucet, merchant (register, update, review),
                         create_vault, top_up_bond, deposit, withdraw, draw, repay,
                         liquidate, admin (freeze, faucet, set_admin)
  tests/test_poolx.rs    12 end-to-end tests on LiteSVM
app/                     Vite + React + TypeScript web app
  src/pages/             Vaults board, Vault page, Portfolio, Merchant desk, Registry
  scripts/seed.ts        Seeds devnet with demo merchants and vaults in every state
  scripts/review.ts      Review queue and decisions from the terminal (admin key)
scripts/                 WSL helpers: build, test, deploy, seed
PRODUCT.md               Product brief
```

### On-chain accounts

- `Config` (PDA `config`): admin, test-USDC mint, treasury, protocol fee, grace period.
- `MerchantProfile` (PDA `merchant, wallet`): desk name, exchange and handle, country, claimed volume, years trading, document fingerprint, review status, reviewer and note.
- `Vault` (PDA `vault, merchant`): linked profile, bond, tier, fees, outstanding principal, track record including reported trades and volume.
- Share mint, reserve and bond reserve: program-owned PDAs per vault.
- `Draw` (PDA `draw, vault, index`): principal, due date, outcome, the merchant's trade report, and the share price right after it closed (this is how the app draws price history without scraping logs).
- `Position` (PDA `position, vault, backer`): running deposited/withdrawn totals, so earnings come straight from chain state.

## Run it

**Devnet program:** see `declare_id!` in `programs/poolx/src/lib.rs` (also in `app/src/idl/poolx.json`).

### Web app

```bash
cd app
npm install
npm run dev          # http://localhost:5173
```

Use Phantom, Solflare or Backpack set to **devnet**, with a little devnet SOL for fees ([faucet.solana.com](https://faucet.solana.com)). Click **Get test USDC** in the app to mint test USDC.

Set `VITE_RPC_URL` to use a private RPC instead of the public devnet endpoint.

For testing without a wallet extension, dev builds can load a throwaway **burner wallet**: run `localStorage.setItem('poolx-burner', '1')` in the browser console and reload, then pick "Burner Wallet". Its key sits in localStorage in plain text, so fund it with devnet SOL only. Production builds never include it.

### Program (inside WSL/Linux, Anchor 1.2.2 + Solana CLI)

```bash
bash scripts/build.sh      # anchor build
bash scripts/test.sh       # 12 LiteSVM tests
bash scripts/deploy.sh     # deploy to devnet with your CLI wallet
bash scripts/sync-idl.sh   # copy IDL + types into the app
bash scripts/seed.sh       # create demo merchants and vaults (generated demo keypairs)
bash scripts/review.sh     # list profiles waiting for review
bash scripts/review.sh <wallet> verified|rejected|suspended [note]
bash scripts/review.sh --set-admin <wallet>   # make e.g. your Phantom wallet the reviewer
```

To review merchants in the app's **Registry** page, connect the admin wallet. On devnet the admin is the CLI wallet that ran the seed; hand the role to a browser wallet with `--set-admin`.

## Demo data

The seeded merchants belong to **generated demo keypairs**, not real merchants, and their exchange handles are made up (all start with `demo_`). Their profits are simulated by minting test USDC.

- Verified, with vaults: Lagos Island Desk, Enugu P2P Desk, Abuja FX Desk, Yaba Campus Desk, Ikeja Night Desk.
- Abuja FX Desk uses a 2-minute term, so it goes overdue during a demo and shows liquidation. Ikeja Night Desk has already been liquidated.
- Surulere Market Desk is **waiting for review**; Kumasi Cedi Desk was **rejected** with a note.

## What's next (full architecture)

Phase 0 (this repo) is one tranche per merchant on devnet. The full platform adds:

- **Verified performance data:** today the trade report on each repayment is the merchant's own. Next: read-only exchange API attestations signed 2-of-3 by independent attestors, then zkTLS proofs (e.g. Reclaim) so merchants prove balances and P2P volume without trusting PoolX.
- **Senior/junior tranches** and an **insurance fund** fed by protocol fees: bond → insurance → junior → senior loss waterfall.
- **Index vault** that spreads passive deposits across merchants under concentration caps.
- **Withdrawal queue** that fills from repayments at epoch close.
- **KYC/KYB providers** behind the review step (Smile ID for merchants, Civic Pass gating for backers), Squads multisig + timelock as the reviewer key.
- **Native on-chain P2P escrow**, so pooled liquidity never leaves the program: the buyer locks an order, the vault escrows USDC, fiat moves by bank transfer, and the merchant confirms release.

## Risks, stated plainly

- Merchants hold drawn capital off-chain. The bond and on-chain limits reduce the risk, but they cannot detect fraud or guarantee repayment; losses beyond the bond fall on backers.
- With real money, pooling public funds for returns is likely regulated (in Nigeria, the SEC's rules on collective investment schemes). This is a devnet prototype, not an offer.
- Share tokens are transferable; the Position account tracks deposits and withdrawals per wallet, so earnings shown for shares received by transfer are approximate.
