/**
 * Screen-record a backer walkthrough of the running app (dev server) on devnet:
 * connect wallet → browse vaults → inspect a vault's bond and limits → deposit USDC → see shares and history.
 *
 * Uses the dev-only burner wallet with a dedicated demo key, driven in Microsoft Edge via playwright-core.
 *   node scripts/record-demo.ts --key      print (and create) the recorder wallet address, to fund with devnet SOL
 *   node scripts/record-demo.ts [vault]    record; vault is the row name to open (default "Enugu P2P Desk")
 * Output: recordings/poolx-backer-walkthrough.mp4. Frames come from the browser's screencast and are
 * assembled by the ffmpeg on your PATH (no extra browser or codec downloads).
 */
import { chromium } from 'playwright-core'
import type { Locator, Page } from 'playwright-core'
import { Keypair } from '@solana/web3.js'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = process.env.APP_URL ?? 'http://localhost:5173'
const OUT_DIR = join(import.meta.dirname, '../../recordings')
const KEY_FILE = join(import.meta.dirname, '.demo-keys', 'recorder.json')

function recorderKey(): Keypair {
  if (existsSync(KEY_FILE)) return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(KEY_FILE, 'utf8'))))
  mkdirSync(join(import.meta.dirname, '.demo-keys'), { recursive: true })
  const kp = Keypair.generate()
  writeFileSync(KEY_FILE, JSON.stringify(Array.from(kp.secretKey)))
  return kp
}

const kp = recorderKey()
if (process.argv[2] === '--key') {
  console.log(kp.publicKey.toBase58())
  process.exit(0)
}
const vaultName = process.argv[2] ?? 'Enugu P2P Desk'

const W = 1440
const H = 900
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

mkdirSync(OUT_DIR, { recursive: true })
const browser = await chromium.launch({ executablePath: BROWSER, headless: true })
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })

// Opt in to the dev burner wallet with the recorder key, and draw a visible cursor (headless video has none).
await context.addInitScript((secret: number[]) => {
  localStorage.setItem('poolx-burner', '1')
  localStorage.setItem('poolx-burner-key', JSON.stringify(secret))
  window.addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div')
    c.style.cssText =
      'position:fixed;left:-40px;top:-40px;width:22px;height:22px;border-radius:50%;' +
      'border:2px solid #1c1714;background:rgb(28 23 20 / 0.12);pointer-events:none;z-index:2147483647;' +
      'transform:translate(-50%,-50%);transition:scale 120ms ease-out'
    document.body.appendChild(c)
    const move = (e: MouseEvent) => {
      c.style.left = `${e.clientX}px`
      c.style.top = `${e.clientY}px`
    }
    document.addEventListener('mousemove', move, true)
    document.addEventListener('mousedown', () => (c.style.scale = '0.7'), true)
    document.addEventListener('mouseup', () => (c.style.scale = '1'), true)
  })
}, Array.from(kp.secretKey))

const page = await context.newPage()
let cursor = { x: W / 2, y: H / 2 }

// Screencast: the browser pushes a frame whenever the page repaints; each frame's timestamp gives its duration.
const FRAMES = join(OUT_DIR, 'frames')
rmSync(FRAMES, { recursive: true, force: true })
mkdirSync(FRAMES, { recursive: true })
const frames: { file: string; t: number }[] = []
const cdp = await context.newCDPSession(page)
cdp.on('Page.screencastFrame', async (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
  const file = join(FRAMES, `${String(frames.length).padStart(6, '0')}.jpg`)
  writeFileSync(file, Buffer.from(f.data, 'base64'))
  frames.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 })
  await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
})
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 })

async function moveTo(p: Page, loc: Locator) {
  await loc.scrollIntoViewIfNeeded()
  const box = await loc.boundingBox()
  if (!box) throw new Error('element not visible')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await p.mouse.move(x, y, { steps: 28 })
  cursor = { x, y }
  await sleep(250)
}
async function click(p: Page, loc: Locator) {
  await moveTo(p, loc)
  await sleep(200)
  await p.mouse.down()
  await sleep(90)
  await p.mouse.up()
}
async function scrollBy(p: Page, dy: number) {
  const steps = Math.max(1, Math.round(Math.abs(dy) / 40))
  for (let i = 0; i < steps; i++) {
    await p.mouse.wheel(0, dy / steps)
    await sleep(16)
  }
  await sleep(400)
}
async function toast(p: Page, text: RegExp) {
  await p.getByText(text).first().waitFor({ timeout: 90_000 })
}

console.log(`recording as ${kp.publicKey.toBase58()}`)

// 1. Board
await page.goto(BASE + '/')
await page.mouse.move(cursor.x, cursor.y)
await page.getByRole('link', { name: vaultName }).waitFor({ timeout: 60_000 })
await sleep(2500)

// 2. Connect wallet
await click(page, page.getByRole('button', { name: 'Connect wallet' }).first())
await sleep(900)
await click(page, page.getByRole('button', { name: /Burner Wallet/ }))
await page.getByRole('button', { name: 'Get test USDC' }).first().waitFor({ timeout: 20_000 })
await sleep(1500)

// Fund the wallet with test USDC from the faucet.
await click(page, page.getByRole('button', { name: 'Get test USDC' }).first())
await toast(page, /test USDC added/)
await sleep(2000)

// 3. Explore the vaults: hover down the table, sort by record.
for (const row of await page.locator('table.quotes tbody tr').all()) {
  await moveTo(page, row.locator('td').first())
  await sleep(350)
}
await click(page, page.getByRole('button', { name: 'Sort by Record' }))
await sleep(1600)
await click(page, page.getByRole('button', { name: 'Sort by Pool' }))
await sleep(1200)

// 4. Open a vault and inspect the bond (collateral) and limits.
await click(page, page.getByRole('link', { name: vaultName }))
await page.getByText('Where the money is').waitFor({ timeout: 30_000 })
await sleep(2500)
await moveTo(page, page.locator('.tape-legend'))
await sleep(1800)
await moveTo(page, page.getByText('Bond locked'))
await sleep(1500)
await click(page, page.getByText('More about this merchant'))
await sleep(2200)
await moveTo(page, page.locator('.quote-price'))
await sleep(1200)

// 5. Deposit USDC.
const amount = page.locator('#amount')
await click(page, amount)
await page.keyboard.type('500', { delay: 160 })
await sleep(1600)
await click(page, page.getByRole('button', { name: 'Deposit USDC' }))
await toast(page, /Deposited/)
await page.getByText('Your position').waitFor({ timeout: 60_000 })
await sleep(1200)
await moveTo(page, page.getByText('Your position'))
await sleep(1200)
await moveTo(page, page.getByText('Shares', { exact: true }))
await sleep(2200)

// 6. Vault activity: the draw history.
await click(page, page.getByText('Draw history'))
await sleep(800)
await scrollBy(page, 420)
await sleep(2500)

// 7. Portfolio: value, shares' worth and earnings across vaults.
await scrollBy(page, -900)
await click(page, page.getByRole('link', { name: 'Portfolio' }))
await page.locator('table.positions tbody tr td[data-col="name"]').first().waitFor({ timeout: 60_000 })
await sleep(1200)
await moveTo(page, page.locator('table.positions tbody tr').first())
await sleep(3000)

await cdp.send('Page.stopScreencast')
const endT = Date.now() / 1000
await context.close()
await browser.close()

// Concat list with real per-frame durations; the last frame holds until the end of the take.
const lines: string[] = []
frames.forEach((f, i) => {
  const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(f.t + 1, endT)
  lines.push(`file '${f.file.replace(/\\/g, '/')}'`, `duration ${Math.max(0.001, next - f.t).toFixed(4)}`)
})
lines.push(`file '${frames[frames.length - 1].file.replace(/\\/g, '/')}'`)
const list = join(FRAMES, 'list.txt')
writeFileSync(list, lines.join('\n'))
const dest = join(OUT_DIR, 'poolx-backer-walkthrough.mp4')
execFileSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,scale=1440:900,format=yuv420p',
    '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', dest],
  { stdio: 'inherit' },
)
rmSync(FRAMES, { recursive: true, force: true })
console.log(`saved ${dest} (${frames.length} frames, ${(endT - frames[0].t).toFixed(1)}s)`)
