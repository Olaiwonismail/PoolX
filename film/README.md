# PoolX film

The motion sections of the 3-minute demo video, designed against the voiceover script. It's one HTML composition on one clock (`film/index.html`), rendered frame by frame to MP4. The live app walkthrough (`recordings/poolx-backer-walkthrough.mp4`, played at 1.75×) fills 1:10–1:50.

## Render

From `app/`, with Microsoft Edge and ffmpeg installed:

```bash
node scripts/render-film.ts                   # all sections + the assembled 3-minute film (~6 min)
node scripts/render-film.ts 02-intro          # one section
node scripts/render-film.ts --stills 30 60    # review frames at these seconds
node scripts/render-film.ts --assemble        # re-join already-rendered sections
```

Output goes to `recordings/film/`:
- `01-problem.mp4`, `02-intro.mp4`, `03-how-it-works.mp4`, `05-why-solana.mp4`, `06-trust.mp4`, `07-closing.mp4`
- `poolx-film-3min-silent.mp4`: all of them, with the demo clip in place, 3:00, no audio

**Preview:** serve the repo (for example `npx serve .` from the repo root) and open `/film/index.html`. Space pauses, the arrow keys jump ±2s, and `?t=45` starts at 0:45.

## Voiceover cues

Start each line when its on-screen words appear. Times are in the final film.

| Time | Voiceover (your script) | On screen |
|---|---|---|
| 0:00 | "P2P crypto trading depends on liquidity." | P2P trading runs on liquidity. |
| 0:04 | "Merchants need capital to fulfil buy and sell orders, but accessing enough working capital can be difficult." | Orders fill a merchant's capital; the fourth won't fit. *Not enough capital.* |
| 0:10 | "Meanwhile, many people have capital they'd like to put to work," | Cut to ink: a field of idle capital. |
| 0:14 | "but don't necessarily want to become P2P merchants themselves." | *Few want to run a P2P desk.* |
| 0:19 | *(beat)* | Merchants on the left, people on the right, a broken link between them. |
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
| 1:55 | "Its programs manage vault contributions, merchant collateral, ownership shares and repayment accounting." | Four cards, one per duty, in the order you say them. |
| 2:02 | "USDC provides a common unit of account," | USDC. |
| 2:07 | "while on-chain records make deposits, capital movements and repayments independently verifiable." | A ledger of confirmed moves; the camera leans in. |
| 2:18 | *(beat)* | Rules enforced by the program. |
| 2:25 | "PoolX makes merchant activity more transparent by giving backers visibility into how their capital is allocated and how vaults perform." | Where the money is: idle, with the merchant, bond. |
| 2:32 | "Collateral and repayment histories provide additional accountability," | The share-price record draws on. |
| 2:36 | "although contributors remain exposed to trading and counterparty risks." | A default: the bond covers first, the rest is loss. |
| 2:45 | "We believe access to P2P liquidity shouldn't be limited to those with large amounts of capital." | Not only for big capital. |
| 2:48 | "With PoolX, people can participate collectively in the infrastructure powering P2P markets." | Everyone, together. → Powering P2P markets. |
| 2:54 | "PoolX. Community-powered liquidity for P2P trading." | End card. |

The Solana section's script is shorter than its 35-second slot, so 2:18–2:25 holds on "Rules enforced by the program." with no voiceover. Either let it breathe, or add one line there: "The bond can't be withdrawn, and anyone can liquidate a late draw."

## Design notes

The film follows `motion.md` (three acts, alternating grounds, a logo turn with one colour flood) and `applestyle.md` (one idea per beat, at most 7 words on screen, two entrance styles, three camera moves, one signature moment, one accent). The palette, type and diagrams are the app's own, so the cut into the live clip is seamless. The storyboard and the audit are in the header comment of `index.html`.
