/**
 * Render the motion sections of film/index.html to MP4, frame by frame (deterministic, 1920×1080, 30 fps),
 * then assemble the full 3-minute film with the demo walkthrough at 1.75× in the 70–110s slot.
 *
 *   node scripts/render-film.ts                    render every section, then assemble
 *   node scripts/render-film.ts 01-problem         render one section (no assembly)
 *   node scripts/render-film.ts --stills 3 12 30   save still frames at these seconds, for review
 *   node scripts/render-film.ts --assemble         only assemble from already-rendered sections
 *
 * Needs Microsoft Edge (or BROWSER=path) and ffmpeg on PATH. Output: recordings/film/.
 */
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '../..')
const OUT = join(ROOT, 'recordings', 'film')
const DEMO = join(ROOT, 'recordings', 'poolx-backer-walkthrough.mp4')
const BADGE = join(ROOT, 'recordings', 'brand', 'poolx-badge.png')
const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const FPS = 30
const PAPER = '0xf3dccb'

const args = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })

async function withPage<T>(fn: (page: import('playwright-core').Page) => Promise<T>): Promise<T> {
  const types: Record<string, string> = { '.html': 'text/html', '.woff2': 'font/woff2', '.js': 'text/javascript', '.svg': 'image/svg+xml' }
  const server = createServer((req, res) => {
    const path = normalize(join(ROOT, decodeURIComponent((req.url ?? '/').split('?')[0])))
    if (!path.startsWith(ROOT) || !existsSync(path)) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path))
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const port = (server.address() as { port: number }).port
  const browser = await chromium.launch({ executablePath: BROWSER, headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    await page.goto(`http://127.0.0.1:${port}/film/index.html?render=1`)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    return await fn(page)
  } finally {
    await browser.close()
    server.close()
  }
}

async function renderSection(page: import('playwright-core').Page, name: string, from: number, to: number) {
  const dest = join(OUT, `${name}.mp4`)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dest], { stdio: ['pipe', 'inherit', 'inherit'] })
  const frames = Math.round((to - from) * FPS)
  const started = Date.now()
  for (let i = 0; i < frames; i++) {
    const t = from + i / FPS
    await page.evaluate((x) => (window as unknown as { renderAt: (t: number) => void }).renderAt(x), t)
    const jpg = await page.screenshot({ type: 'jpeg', quality: 94 })
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r))
    if (i % 150 === 0) process.stdout.write(`  ${name} ${i}/${frames}\r`)
  }
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
  console.log(`  ${name}: ${frames} frames in ${((Date.now() - started) / 1000).toFixed(0)}s → ${dest}`)
}

function assemble(sections: [string, number, number][]) {
  const parts = sections.map(([n]) => join(OUT, `${n}.mp4`))
  const before = parts.slice(0, 3), after = parts.slice(3)
  const inputs = [...before, DEMO, ...after].flatMap((p) => ['-i', p])
  const n = before.length + 1 + after.length
  // The "LIVE DEMO" label (recordings/brand/poolx-badge.png, from scripts/brand-assets.ts) as a looped still.
  inputs.push('-loop', '1', '-framerate', String(FPS), '-t', '40', '-i', BADGE)
  const badgeIdx = n
  const norm = (i: number) => `[${i}:v]fps=${FPS},scale=1920:1080,setsar=1,format=yuv420p[v${i}]`
  const demoIdx = before.length
  // The live clip reads as a screen recording: inset 1568×980 in a 2px ink frame on salmon, labelled underneath.
  const demo =
    `[${demoIdx}:v]setpts=PTS/1.75,trim=duration=40,setpts=PTS-STARTPTS,fps=${FPS},scale=1568:980,` +
    `pad=1572:984:2:2:color=0x1c1714,pad=1920:1080:174:16:color=${PAPER},setsar=1[dm];` +
    `[${badgeIdx}:v]format=rgba,fade=t=in:st=0.3:d=0.5:alpha=1[bd];` +
    `[dm][bd]overlay=176:1014,format=yuv420p[v${demoIdx}]`
  const chains = Array.from({ length: n }, (_, i) => (i === demoIdx ? demo : norm(i)))
  const filter = `${chains.join(';')};${Array.from({ length: n }, (_, i) => `[v${i}]`).join('')}concat=n=${n}:v=1:a=0[out]`
  const dest = join(OUT, 'poolx-film-3min-silent.mp4')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dest], { stdio: 'inherit' })
  console.log(`assembled → ${dest}`)
}

if (args[0] === '--stills') {
  const times = args.slice(1).map(Number)
  const dir = join(OUT, 'stills')
  mkdirSync(dir, { recursive: true })
  await withPage(async (page) => {
    for (const t of times) {
      await page.evaluate((x) => (window as unknown as { renderAt: (t: number) => void }).renderAt(x), t)
      writeFileSync(join(dir, `t${String(t).replace('.', '_')}.png`), await page.screenshot({ type: 'png' }))
    }
  })
  console.log(`stills → ${dir}`)
} else {
  const sections = await withPage(async (page) => {
    const all = (await page.evaluate(() => (window as unknown as { SECTIONS: [string, number, number][] }).SECTIONS))
    if (args[0] === '--assemble') return all
    const pick = args.length ? all.filter(([n]) => args.includes(n)) : all
    for (const [n, a, b] of pick) await renderSection(page, n, a, b)
    return all
  })
  if (args.length === 0 || args[0] === '--assemble') assemble(sections)
}
