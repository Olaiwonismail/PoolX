import type { BN } from '@anchor-lang/core'

export const DECIMALS = 6
export const UNIT = 1_000_000

export type Num = BN | bigint | number

export function toNum(v: Num): number {
  if (typeof v === 'number') return v
  if (typeof v === 'bigint') return Number(v)
  return Number(v.toString())
}

/** Base units (6 dp) to a dollar number. */
export const usd = (v: Num) => toNum(v) / UNIT

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const moneyCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function fmtUsd(v: Num, opts: { compact?: boolean } = {}) {
  const n = usd(v)
  if (opts.compact && Math.abs(n) >= 100_000) return moneyCompact.format(n)
  return money.format(n)
}

/** USDC per share, quoted like a market price. */
export function fmtPrice(p: number) {
  return p.toFixed(4)
}

export function fmtPct(p: number, signed = true) {
  const s = (p * 100).toFixed(2) + '%'
  return signed && p > 0 ? '+' + s : s
}

export function fmtBps(bps: number) {
  return (bps / 100).toFixed(bps % 100 === 0 ? 0 : 1) + '%'
}

export function shortKey(k: string, n = 4) {
  return `${k.slice(0, n)}…${k.slice(-n)}`
}

export function fmtDuration(secs: number) {
  const s = Math.max(0, Math.round(Math.abs(secs)))
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`
  if (s < 86_400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
  return `${Math.floor(s / 86_400)}d ${Math.floor((s % 86_400) / 3600)}h`
}

export function fmtTerm(secs: number) {
  if (secs % 86_400 === 0) return `${secs / 86_400} day${secs === 86_400 ? '' : 's'}`
  if (secs % 3600 === 0) return `${secs / 3600} h`
  if (secs % 60 === 0) return `${secs / 60} min`
  return `${secs} s`
}

export function fmtDate(unix: number) {
  return new Date(unix * 1000).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Parse a dollar string typed by a person into base units. */
export function parseUsd(s: string): bigint | null {
  const t = s.replace(/[,\s$]/g, '')
  if (!/^\d*(\.\d{0,6})?$/.test(t) || t === '' || t === '.') return null
  const [whole, frac = ''] = t.split('.')
  return BigInt(whole || '0') * BigInt(UNIT) + BigInt((frac + '000000').slice(0, 6))
}
