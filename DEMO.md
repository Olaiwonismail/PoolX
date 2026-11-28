# PoolX demo video script (under 3 minutes)

Record at 1440×900 in a browser with Phantom on **devnet**. Before recording: run `bash scripts/seed.sh` (or re-seed just Abuja with `bash scripts/seed.sh merchant-abuja` on a fresh merchant key) so a vault is overdue, and have about 0.5 devnet SOL in your Phantom wallet.

| Time | Screen | What you say |
|---|---|---|
| 0:00–0:15 | Vaults board | "On P2P desks like Binance P2P, a handful of big merchants own the liquidity. PoolX lets anyone back a verified merchant with USDC and share the profit, with the rules enforced on Solana." |
| 0:15–0:35 | Board: point at the summary line and the capital tape | "Every vault is quoted like a market counter: share price, pool size, and where the money is. Tan is idle, indigo is out with the merchant, and the black block is the merchant's bond, locked on-chain." |
| 0:35–1:00 | Lagos Island Desk page | "Lagos Island Desk has repaid three cycles on time, so the program moved it to tier 2: it can now draw 4× its bond. The share price is up from 1.0000, and each step in the chart is a repayment recorded on-chain." |
| 1:00–1:25 | Click **Get test USDC**, deposit $500 into Enugu P2P Desk | "As a backer I deposit 500 test USDC. I get shares at today's price." Show the toast's Explorer link. |
| 1:25–2:05 | Switch to the merchant wallet → Merchant desk: draw, then repay with profit | "As the merchant, my draw has to fit inside my credit limit; the meter shows it. I trade off-chain, then repay principal plus profit. The split is computed on-chain: PoolX's fee, my operator fee, and the rest raises the backers' share price." |
| 2:05–2:35 | Abuja FX Desk (overdue) → **Liquidate bond to backers** | "If a merchant doesn't repay, nobody has to trust an admin. Once the due date plus grace has passed, anyone can liquidate: the bond moves to backers and the loss is written into the share price, transparently." |
| 2:35–2:55 | Portfolio | "My portfolio shows value and earnings, read straight from on-chain Position accounts." |
| 2:55–3:00 | Board | "PoolX: community liquidity for P2P, with trust enforced where it can be. Next: verified exchange data with zkTLS, tranches, and a native on-chain P2P escrow." |

Tip: if you can't switch wallets quickly, use the seeded vaults for the merchant side (their history already shows draw → repay) and do the live part as a backer plus the liquidation.
