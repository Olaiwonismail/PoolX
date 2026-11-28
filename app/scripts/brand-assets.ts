/**
 * Submission artwork and screenshots → recordings/brand/.
 *   node scripts/brand-assets.ts
 * Logo (1024×1024) and banner (1500×500) come from film/brand.html; screenshots come from the running dev
 * server (APP_URL, default http://localhost:5173) at 1440×900, saved as JPEG to stay under 1 MB.
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '../..')
const OUT = join(ROOT, 'recordings', 'brand')
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
mkdirSync(OUT, { recursive: true })

const types: Record<string, string> = { '.html': 'text/html', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  const path = normalize(join(ROOT, decodeURIComponent((req.url ?? '/').split('?')[0])))
  if (!path.startsWith(ROOT) || !existsSync(path)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path))
})
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
const port = (server.address() as { port: number }).port
const browser = await chromium.launch({ executablePath: BROWSER, headless: true })

for (const [asset, w, h] of [['logo', 1024, 1024], ['banner', 1500, 500], ['badge', 900, 120]] as const) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.goto(`http://127.0.0.1:${port}/film/brand.html?asset=${asset}`)
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.locator('#art').screenshot({ path: join(OUT, `poolx-${asset}.png`), omitBackground: asset === 'badge' })
  await page.close()
}
if (process.argv[2] === '--badge-only') {
  await browser.close()
  server.close()
  process.exit(0)
}

const shots: [string, string, string][] = [
  ['1-vaults', '/', 'Lagos Island Desk'],
  ['2-vault', '/vault/9zCSryDMD3T3YqEKME84f22c6tcQcz4y1XvM88jN9aMG', 'Where the money is'],
  ['3-registry', '/registry', 'Merchant registry'],
]
for (const [name, path, ready] of shots) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(APP + path)
  await page.getByText(ready).first().waitFor({ timeout: 60_000 })
  await page.waitForTimeout(2500)
  const file = join(OUT, `poolx-screenshot-${name}.jpg`)
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 })
  console.log(`${name}: ${(statSync(file).size / 1024).toFixed(0)} KB`)
  await page.close()
}

await browser.close()
server.close()
console.log(`saved → ${OUT}`)
