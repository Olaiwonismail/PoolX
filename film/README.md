# PoolX film

The motion sections of the demo video, designed against the voiceover script. It's one HTML composition on one clock (`film/index.html`), rendered frame by frame to MP4. The live app walkthrough (`recordings/poolx-backer-walkthrough.mp4`, played at 1.75×) fills 1:10–1:50. Total running time: **2:58**.

## Running order

| Time | Section |
|---|---|
| 0:00–0:25 | The problem |
| 0:25–0:45 | Who we are: introducing PoolX |
| 0:45–1:10 | How it works |
| 1:10–1:50 | Demo (live app) |
| 1:50–2:15 | Why Solana |
| 2:15–2:34 | Trust and risk |
| 2:34–2:46 | Our impact |
| 2:46–2:58 | Closing |

## Render

From `app/`, with Microsoft Edge and ffmpeg installed:

```bash
node scripts/render-film.ts                   # all sections + the assembled film (~6 min)
node scripts/render-film.ts 07-impact         # one section
node scripts/render-film.ts --stills 30 60    # review frames at these seconds
node scripts/render-film.ts --assemble        # re-join already-rendered sections
```

Output goes to `recordings/film/`:
- `01-problem`, `02-intro`, `03-how-it-works`, `05-why-solana`, `06-trust`, `07-impact`, `08-closing` (`.mp4`)
- `poolx-film-3min-silent.mp4`: all of them, with the demo clip in place, 2:58, no audio

**Preview:** serve the repo (for example `npx serve .` from the repo root) and open `/film/index.html`. Space pauses, the arrow keys jump ±2s, and `?t=45` starts at 0:45.

## Voiceover cues

Start each line when its on-screen words appear. Times are in the final film. Lines marked **new** are additions to your script; the rest are yours as written.

| Time | Voiceover | On screen |
|---|---|---|
| 0:00 | "P2P crypto trading depends on liquidity." | P2P trading runs on liquidity. |
| 0:04 | "Merchants need capital to fulfil buy and sell orders, but accessing enough working capital can be difficult." | Orders fill a merchant's capital; the fourth won't fit. *Not enough capital.* |
| 0:10 | "Meanwhile, many people have capital they'd like to put to work," | Cut to ink: a field of idle capital. |
| 0:14 | "but don't necessarily want to become P2P merchants themselves." | *Few want to run a P2P desk.* |
| 0:20 | **new:** "And there's no transparent way to connect the two." | Merchants and people, a broken link. *No transparent way to connect them.* |
| 0:25 | "What if these two groups could connect?" | The link closes in green. |
| 0:28 | "Introducing PoolX," | The logo draws on; salmon floods out from it. |
| 0:33 | "a community-backed liquidity platform that allows individuals to collectively fund verified P2P merchants using USDC" | Backers send USDC into a verified merchant vault. |
| 0:38 | "and participate in the profits generated from their trading activity." | Share price counts 1.0000 → 1.0165. |
| 0:45 | "Here's how it works." | The vault appears. |
| 0:47 | "Merchants create funding vaults and deposit collateral as security." | The bond locks beside the pool. |
| 0:51 | "Backers contribute USDC and receive shares representing their ownership of the vault." | Backers A, B and C fill the pool and get shares. |
| 0:56 | "Merchants can access capital within predefined limits," | Draw limit; part of the pool goes out (indigo). |
| 0:59 | "and repayments increase the vault's value." | It returns with profit; price 1.0120. |
| 1:02 | "Each backer participates proportionally." | Each backer +1.2%. |
| 1:10 | *(demo voiceover; see VOICEOVER.md)* | Live app at 1.75×. |
| 1:50 | "Solana provides the infrastructure behind PoolX." | Built on Solana. |
| 1:54 | "Its programs manage vault contributions, merchant collateral, ownership shares and repayment accounting." | Four cards, one per duty, in the order you say them. |
| 2:00 | "USDC provides a common unit of account," | USDC. |
| 2:04 | "while on-chain records make deposits, capital movements and repayments independently verifiable." | A ledger of confirmed moves; the camera leans in. |
| 2:11 | *(beat, or **new:** "The bond can't be withdrawn, and anyone can liquidate a late draw.")* | Rules enforced by the program. |
| 2:15 | "PoolX makes merchant activity more transparent by giving backers visibility into how their capital is allocated and how vaults perform." | Where the money is: idle, with the merchant, bond. |
| 2:22 | "Collateral and repayment histories provide additional accountability," | The share-price record draws on. |
| 2:27 | "although contributors remain exposed to trading and counterparty risks." | A default: the bond covers first, the rest is loss. |
| 2:34 | **new:** "Merchants get capital to fill more orders and grow." | Who PoolX helps. Merchants: the capital bar grows. |
| 2:37 | **new:** "Backers share in P2P profits without running a desk." | Backers turn green. |
| 2:40 | **new:** "And P2P markets get more liquidity where it's needed." | P2P markets: order depth fills out. |
| 2:46 | "We believe access to P2P liquidity shouldn't be limited to those with large amounts of capital." | Not only for big capital. |
| 2:50 | "PoolX. Community-powered liquidity for P2P trading." | End card. |

Your closing line "With PoolX, people can participate collectively in the infrastructure powering P2P markets" is dropped: the impact beat now says it, and the film has to stay under three minutes.

## Design notes

The film follows `motion.md` (acts, alternating grounds, a logo turn with one colour flood) and `applestyle.md` (one idea per beat, at most 7 words on screen, two entrance styles, three camera moves, one signature moment, one accent). The palette, type and diagrams are the app's own, so the cut into the live clip is seamless. The storyboard and the audit are in the header comment of `index.html`.
