import type { IdlAccounts } from '@anchor-lang/core'
import { PublicKey } from '@solana/web3.js'
import type { Connection } from '@solana/web3.js'
import { unpackAccount, unpackMint } from '@solana/spl-token'
import type { Poolx } from '../idl/poolx'
import { ata, configPda, drawPda, merchantPda, usdcMintPda } from './program'
import type { PoolxProgram } from './program'
import { toNum } from './format'

export type VaultAccount = IdlAccounts<Poolx>['vault']
export type DrawAccount = IdlAccounts<Poolx>['draw']
export type ConfigAccount = IdlAccounts<Poolx>['config']
export type ProfileAccount = IdlAccounts<Poolx>['merchantProfile']
export type MerchantStatus = 'pending' | 'verified' | 'rejected' | 'suspended'

export interface ProfileView {
  address: PublicKey
  acc: ProfileAccount
  status: MerchantStatus
}

const toProfile = (address: PublicKey, acc: ProfileAccount): ProfileView => ({
  address,
  acc,
  status: enumKey<MerchantStatus>(acc.status),
})

export type VaultStatus = 'active' | 'frozen' | 'defaulted'
export type DrawStatus = 'open' | 'repaid' | 'repaidLate' | 'defaulted'

export const enumKey = <T extends string>(e: object): T => Object.keys(e)[0] as T

const TIER_MULTIPLE_BPS: Record<number, number> = { 1: 30_000, 2: 40_000, 3: 60_000, 4: 80_000 }
export const tierMultiple = (tier: number) => (TIER_MULTIPLE_BPS[tier] ?? 80_000) / 10_000

export interface VaultView {
  address: PublicKey
  acc: VaultAccount
  status: VaultStatus
  /** All amounts in base units (6 dp) as numbers; devnet scale keeps these well inside 2^53. */
  idle: number
  out: number
  bondHeld: number
  supply: number
  nav: number
  price: number
  creditLimit: number
  openDraw: DrawAccount | null
  openDrawAddress: PublicKey | null
  /** The merchant's registered profile (who they are, whether PoolX verified them). */
  profile: ProfileView | null
}

export interface DrawTiming {
  state: 'ok' | 'dueSoon' | 'overdue' | 'liquidatable'
  secsToDue: number
  secsToLiquidatable: number
}

export function drawTiming(draw: DrawAccount, graceSecs: number, now = Date.now() / 1000): DrawTiming {
  const due = toNum(draw.dueAt)
  const term = due - toNum(draw.drawnAt)
  const secsToDue = due - now
  const secsToLiquidatable = due + graceSecs - now
  let state: DrawTiming['state'] = 'ok'
  if (secsToLiquidatable < 0) state = 'liquidatable'
  else if (secsToDue < 0) state = 'overdue'
  else if (secsToDue < Math.max(60, term * 0.2)) state = 'dueSoon'
  return { state, secsToDue, secsToLiquidatable }
}

export async function fetchConfig(program: PoolxProgram): Promise<ConfigAccount | null> {
  return program.account.config.fetchNullable(configPda())
}

export async function fetchVaults(program: PoolxProgram): Promise<VaultView[]> {
  const conn = program.provider.connection
  const vaults = await program.account.vault.all()
  if (vaults.length === 0) return []

  const keys: PublicKey[] = []
  for (const v of vaults) keys.push(v.account.reserve, v.account.bondReserve, v.account.shareMint)
  const infos = await getMany(conn, keys)

  const openDrawKeys = vaults
    .filter((v) => v.account.openDraw)
    .map((v) => drawPda(v.publicKey, toNum(v.account.drawCount) - 1))
  const [openDraws, profiles] = await Promise.all([
    openDrawKeys.length ? program.account.draw.fetchMultiple(openDrawKeys) : Promise.resolve([]),
    program.account.merchantProfile.fetchMultiple(vaults.map((v) => v.account.profile)),
  ])
  const drawByVault = new Map<string, { acc: DrawAccount; key: PublicKey }>()
  openDraws.forEach((d, i) => {
    if (d) drawByVault.set(d.vault.toBase58(), { acc: d, key: openDrawKeys[i] })
  })

  return vaults.map((v, i) => {
    const [reserveInfo, bondInfo, mintInfo] = infos.slice(i * 3, i * 3 + 3)
    const idle = reserveInfo ? Number(unpackAccount(keys[i * 3], reserveInfo).amount) : 0
    const bondHeld = bondInfo ? Number(unpackAccount(keys[i * 3 + 1], bondInfo).amount) : 0
    const supply = mintInfo ? Number(unpackMint(keys[i * 3 + 2], mintInfo).supply) : 0
    const out = toNum(v.account.outstandingPrincipal)
    const nav = idle + out
    const od = drawByVault.get(v.publicKey.toBase58())
    const prof = profiles[i]
    return {
      address: v.publicKey,
      acc: v.account,
      status: enumKey<VaultStatus>(v.account.status),
      idle,
      out,
      bondHeld,
      supply,
      nav,
      price: supply > 0 ? nav / supply : 1,
      creditLimit: (toNum(v.account.bondAmount) * (TIER_MULTIPLE_BPS[v.account.tier] ?? 80_000)) / 10_000,
      openDraw: od?.acc ?? null,
      openDrawAddress: od?.key ?? null,
      profile: prof ? toProfile(v.account.profile, prof) : null,
    }
  })
}

async function getMany(conn: Connection, keys: PublicKey[]) {
  const out = []
  for (let i = 0; i < keys.length; i += 99) {
    out.push(...(await conn.getMultipleAccountsInfo(keys.slice(i, i + 99))))
  }
  return out
}

export async function fetchProfile(program: PoolxProgram, authority: PublicKey): Promise<ProfileView | null> {
  const address = merchantPda(authority)
  const acc = await program.account.merchantProfile.fetchNullable(address)
  return acc ? toProfile(address, acc) : null
}

export async function fetchProfiles(program: PoolxProgram): Promise<ProfileView[]> {
  const all = await program.account.merchantProfile.all()
  return all.map((p) => toProfile(p.publicKey, p.account)).sort((a, b) => toNum(b.acc.submittedAt) - toNum(a.acc.submittedAt))
}

export async function fetchDraws(program: PoolxProgram, vault: PublicKey, count: number) {
  if (count === 0) return []
  const keys = Array.from({ length: count }, (_, i) => drawPda(vault, i))
  const draws = await program.account.draw.fetchMultiple(keys)
  return draws
    .map((d, i) => (d ? { key: keys[i], acc: d } : null))
    .filter((d): d is { key: PublicKey; acc: DrawAccount } => d !== null)
    .reverse()
}

export async function tokenBalance(conn: Connection, account: PublicKey): Promise<number> {
  const info = await conn.getAccountInfo(account)
  if (!info) return 0
  return Number(unpackAccount(account, info).amount)
}

export async function usdcBalance(conn: Connection, owner: PublicKey) {
  return tokenBalance(conn, ata(owner, usdcMintPda()))
}

// ---------------- history, straight from accounts ----------------
// Every closed Draw stores the share price right after it closed, and every backer has a Position
// account with running deposit/withdraw totals. No transaction-log scraping, so the public RPC's
// getTransaction rate limits never matter.

export interface PricePoint {
  time: number
  price: number
  kind: 'start' | 'repaid' | 'late' | 'liquidated'
}

const PRICE_SCALE = 1_000_000_000

export function priceSeries(draws: { acc: DrawAccount }[], createdAt: number): PricePoint[] {
  const closed = draws
    .filter((d) => enumKey<DrawStatus>(d.acc.status) !== 'open' && toNum(d.acc.priceAfter) > 0)
    .sort((a, b) => toNum(a.acc.closedAt) - toNum(b.acc.closedAt))
  const pts: PricePoint[] = [{ time: createdAt, price: 1, kind: 'start' }]
  for (const d of closed) {
    const s = enumKey<DrawStatus>(d.acc.status)
    pts.push({
      time: toNum(d.acc.closedAt),
      price: toNum(d.acc.priceAfter) / PRICE_SCALE,
      kind: s === 'repaid' ? 'repaid' : s === 'repaidLate' ? 'late' : 'liquidated',
    })
  }
  return pts
}

export interface Position {
  vault: VaultView
  shares: number
  value: number
  netDeposited: number | null
}

export async function fetchPositions(
  program: PoolxProgram,
  owner: PublicKey,
  vaults: VaultView[],
): Promise<Position[]> {
  const conn = program.provider.connection
  const shareAtas = vaults.map((v) => ata(owner, v.acc.shareMint))
  const [infos, records] = await Promise.all([
    getMany(conn, shareAtas),
    // Position layout: 8-byte discriminator, vault (32), backer (32), ...
    program.account.position.all([{ memcmp: { offset: 8 + 32, bytes: owner.toBase58() } }]),
  ])
  const byVault = new Map(records.map((r) => [r.account.vault.toBase58(), r.account]))
  return vaults
    .map((v, i) => {
      const info = infos[i]
      const shares = info ? Number(unpackAccount(shareAtas[i], info).amount) : 0
      const rec = byVault.get(v.address.toBase58())
      return {
        vault: v,
        shares,
        value: shares * v.price,
        netDeposited: rec ? toNum(rec.deposited) - toNum(rec.withdrawn) : null,
      }
    })
    .filter((p) => p.shares > 0)
}

export { PublicKey }
