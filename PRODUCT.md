# Product

<!-- impeccable:product-schema 1 -->

> Written while the owner was away, from what they said in conversation on 2026-11-28. Facts marked *(inferred)* were not confirmed by them yet.

## Platform

web

## Stack

Delegated: Vite + React + TypeScript web app in `app/`, talking to an Anchor 1.2.2 Solana program in `programs/poolx/` on devnet. Wallets through Solana Wallet Adapter (Wallet Standard: Phantom, Solflare, Backpack).

## Users

- **Backers**: ordinary people, many of them students and young earners in Nigeria and other emerging markets, who want to earn from P2P crypto exchange activity without running a merchant account themselves. They deposit small amounts of USDC.
- **Merchants**: verified P2P crypto merchants (e.g. on Binance P2P) who have some capital and a track record but need more working capital than they own.
- **Hackathon judges** *(evaluation audience)*: Dev3pack Global Hackathon judges reviewing a demo video under 3 minutes and the live devnet app.

## Product Purpose

PoolX lets many people collectively fund verified P2P merchants. Backers pool USDC into a merchant's vault and get shares; the merchant posts a bond that stays locked, draws working capital up to a multiple of that bond, trades off-chain, and repays principal plus profit. Profit raises the share price. If a draw goes unpaid past its deadline, anyone can liquidate the bond to backers.

Success: a backer can see, in plain terms, who they are funding, how that merchant has behaved, what their money is doing right now, and what they have earned.

## Positioning

Turns P2P liquidity provision, today dominated by a few large merchants, into something ordinary people can share in. The mechanism a neighbouring product could not truthfully copy: the trust is made visible and enforced where it can be. The bond is locked on-chain and never drawable, draws can only go to a whitelisted payout account, credit limits grow only with an on-time track record, and liquidation needs no admin.

## Operating Context

- Trading itself happens off-chain on centralized P2P desks, with fiat moving by bank transfer or mobile money. Solana records ownership, draws, repayments and enforces the rules.
- Phase 0 runs on devnet with the program's own test USDC (a faucet in the app). No real money.
- Lagos/Nigeria P2P context: naira, bank transfers, frozen-account and fraudulent-payment risk are real parts of the merchant's world.

## Capabilities and Constraints

- Program instructions: initialize config, faucet (devnet), register / update / review merchant profile (vaults and draws require a verified profile), create vault (name, bond, operator fee, term), top up bond, deposit, withdraw (idle funds only), draw (one open draw, up to tier multiple × bond), repay (gross returned plus a trade report of completed trades and volume; split into protocol fee, operator fee, backer profit), liquidate (permissionless after due + grace), admin freeze/unfreeze and faucet toggle.
- Tiers 1–4 = 3×, 4×, 6×, 8× bond. Three on-time cycles in a row raise a tier; a late repay drops one.
- Terminology: *vault*, *backer*, *merchant*, *bond*, *draw*, *repay*, *share price*, *idle* vs *out with merchant*, *tier*, *credit limit*, *liquidate*.
- Undecided: real exchange-data verification (API attestations, zkTLS) is planned, not built. Regulatory structure is undecided.

## Brand Commitments

Name: **PoolX**. No other brand assets exist yet.

## Evidence on Hand

None. There are no real merchants, backers, returns or testimonials. Any demo data must be labelled as devnet/demo; never present returns, user counts or partners as real.

## Product Principles

1. Show where the money is. Idle, out with the merchant, bond, and earned should always be visible and never blurred.
2. Trust is earned in public. Track record (cycles, on-time rate, defaults) sits next to every chance to deposit.
3. Name the risk plainly. Backers can lose money if a merchant defaults beyond the bond; say so where it matters, without fear-mongering.
4. Legible to non-crypto people. Dollar amounts and plain words first; addresses and signatures second.

## Accessibility & Inclusion

*(inferred)* Many users will be on mid-range Android phones and patchy mobile data in Nigeria: the app must work well at 360–400px widths and stay light.
