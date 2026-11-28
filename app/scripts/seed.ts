/**
 * Seed PoolX on devnet with demo vaults covering every state the app shows.
 * All merchants and backers here are generated demo keypairs, not real people.
 *
 * Run inside WSL (reads the Solana CLI wallet):
 *   cd app && node scripts/seed.ts
 * Re-running skips anything that already exists.
 */
import { AnchorProvider, BN, Program, Wallet } from '@anchor-lang/core'
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from '@solana/web3.js'
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import idl from '../src/idl/poolx.json' with { type: 'json' }
import type { Poolx } from '../src/idl/poolx.ts'

const RPC = process.env.RPC_URL ?? 'https://api.devnet.solana.com'
const USDC = 1_000_000
const conn = new Connection(RPC, 'confirmed')
const PROGRAM_ID = new PublicKey(idl.address)

const enc = (s: string) => Buffer.from(s)
const pda = (seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0]
const config = pda([enc('config')])
const mint = pda([enc('test_usdc')])
const treasury = pda([enc('treasury')])
const vaultOf = (m: PublicKey) => pda([enc('vault'), m.toBuffer()])
const drawOf = (v: PublicKey, i: number) => {
  const le = Buffer.alloc(8)
  le.writeBigUInt64LE(BigInt(i))
  return pda([enc('draw'), v.toBuffer(), le])
}
const ata = (owner: PublicKey, m = mint) => getAssociatedTokenAddressSync(m, owner, true)

function loadKeypair(path: string) {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(path, 'utf8'))))
}

// Demo keys live next to this script (gitignored) so re-runs reuse the same merchants.
const KEY_DIR = join(import.meta.dirname, '.demo-keys')
mkdirSync(KEY_DIR, { recursive: true })
function demoKey(name: string) {
  const p = join(KEY_DIR, `${name}.json`)
  if (existsSync(p)) return loadKeypair(p)
  const kp = Keypair.generate()
  writeFileSync(p, JSON.stringify(Array.from(kp.secretKey)))
  return kp
}

const admin = loadKeypair(process.env.ADMIN_KEYPAIR ?? join(homedir(), '.config/solana/id.json'))
const programFor = (kp: Keypair) =>
  new Program<Poolx>(idl as Poolx, new AnchorProvider(conn, new Wallet(kp), { commitment: 'confirmed' }))

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function retry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (i >= 4 || /custom program error|Error Code|already in use/.test(msg)) throw e
      console.log(`  ${label}: retrying (${msg.slice(0, 80)})`)
      await sleep(1500 * (i + 1))
    }
  }
}

async function fundSol(to: PublicKey, sol: number) {
  const bal = await conn.getBalance(to)
  if (bal >= sol * LAMPORTS_PER_SOL * 0.6) return
  const tx = new Transaction().add(
    SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: to, lamports: Math.round(sol * LAMPORTS_PER_SOL) }),
  )
  await retry('fund', () => sendAndConfirmTransaction(conn, tx, [admin]))
}

async function faucet(kp: Keypair, dollars: number) {
  const p = programFor(kp)
  await retry('faucet', () =>
    p.methods
      .faucet(new BN(dollars * USDC))
      .accountsPartial({
        user: kp.publicKey,
        config,
        usdcMint: mint,
        userUsdc: ata(kp.publicKey),
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc(),
  )
}

async function ensureConfig() {
  const p = programFor(admin)
  const existing = await p.account.config.fetchNullable(config)
  if (existing) {
    console.log('config exists')
    return
  }
  // 10% protocol fee on profit; 2-minute grace after a missed due date so the demo can show liquidation.
  await retry('init config', () =>
    p.methods
      .initializeConfig(1000, new BN(120))
      .accountsPartial({
        admin: admin.publicKey,
        config,
        usdcMint: mint,
        treasury,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc(),
  )
  console.log('config initialised')
}

interface VaultPlan {
  key: string
  name: string
  bond: number
  feeBps: number
  termSecs: number
  deposits: [string, number][]
  /** Completed cycles: [principal, gross returned]. */
  cycles: [number, number][]
  /** Leave a draw open at the end. */
  openDraw?: number
}

const PLANS: VaultPlan[] = [
  {
    key: 'merchant-lagos',
    name: 'Lagos Island Desk',
    bond: 1_500,
    feeBps: 3000,
    termSecs: 7 * 86_400,
    deposits: [
      ['backer-1', 4_000],
      ['backer-2', 3_500],
      ['backer-3', 1_500],
    ],
    cycles: [
      [4_500, 4_581],
      [4_500, 4_590],
      [4_500, 4_576],
    ],
    openDraw: 6_000,
  },
  {
    key: 'merchant-enugu',
    name: 'Enugu P2P Desk',
    bond: 800,
    feeBps: 2500,
    termSecs: 3 * 86_400,
    deposits: [
      ['backer-2', 1_800],
      ['backer-3', 1_200],
    ],
    cycles: [[2_400, 2_452]],
  },
  {
    key: 'merchant-abuja',
    name: 'Abuja FX Desk',
    bond: 500,
    feeBps: 3500,
    termSecs: 120,
    deposits: [['backer-1', 2_000]],
    cycles: [],
    openDraw: 1_500,
  },
  {
    key: 'merchant-yaba',
    name: 'Yaba Campus Desk',
    bond: 300,
    feeBps: 2000,
    termSecs: 86_400,
    deposits: [],
    cycles: [],
  },
  {
    // Goes overdue in a minute; `node scripts/liquidate.ts` then shows a default end to end.
    key: 'merchant-ikeja',
    name: 'Ikeja Night Desk',
    bond: 400,
    feeBps: 3000,
    termSecs: 60,
    deposits: [['backer-3', 1_600]],
    cycles: [[1_200, 1_224]],
    openDraw: 1_200,
  },
]

async function vaultAccounts(merchant: Keypair) {
  const vault = vaultOf(merchant.publicKey)
  const p = programFor(merchant)
  const v = await p.account.vault.fetch(vault)
  return { p, vault, v }
}

async function runPlan(plan: VaultPlan) {
  console.log(`\n== ${plan.name}`)
  const merchant = demoKey(plan.key)
  await fundSol(merchant.publicKey, 0.08)
  const vault = vaultOf(merchant.publicKey)
  const mp = programFor(merchant)
  if (await mp.account.vault.fetchNullable(vault)) {
    console.log('  vault exists, skipping')
    return
  }

  const profit = plan.cycles.reduce((s, [a, b]) => s + (b - a), 0)
  await faucet(merchant, plan.bond + profit + 50)

  await retry('create vault', () =>
    mp.methods
      .createVault(plan.name, plan.feeBps, new BN(plan.termSecs), new BN(plan.bond * USDC))
      .accountsPartial({
        merchant: merchant.publicKey,
        config,
        vault,
        shareMint: pda([enc('shares'), vault.toBuffer()]),
        reserve: pda([enc('reserve'), vault.toBuffer()]),
        bondReserve: pda([enc('bond'), vault.toBuffer()]),
        usdcMint: mint,
        merchantUsdc: ata(merchant.publicKey),
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .preInstructions([
        createAssociatedTokenAccountIdempotentInstruction(merchant.publicKey, ata(merchant.publicKey), merchant.publicKey, mint),
      ])
      .rpc(),
  )
  console.log(`  vault ${vault.toBase58()}`)

  for (const [who, dollars] of plan.deposits) {
    const backer = demoKey(who)
    await fundSol(backer.publicKey, 0.04)
    await faucet(backer, dollars)
    const { v } = await vaultAccounts(merchant)
    const bp = programFor(backer)
    await retry('deposit', () =>
      bp.methods
        .deposit(new BN(dollars * USDC))
        .accountsPartial({
          backer: backer.publicKey,
          vault,
          shareMint: v.shareMint,
          reserve: v.reserve,
          backerUsdc: ata(backer.publicKey),
          backerShares: ata(backer.publicKey, v.shareMint),
          position: pda([enc('position'), vault.toBuffer(), backer.publicKey.toBuffer()]),
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    )
    console.log(`  ${who} deposited $${dollars}`)
  }

  const doDraw = async (dollars: number) => {
    const { v } = await vaultAccounts(merchant)
    await retry('draw', () =>
      mp.methods
        .draw(new BN(dollars * USDC))
        .accountsPartial({
          merchant: merchant.publicKey,
          vault,
          draw: drawOf(vault, v.drawCount.toNumber()),
          reserve: v.reserve,
          payout: v.payout,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    )
  }

  for (const [principal, gross] of plan.cycles) {
    await doDraw(principal)
    const { v } = await vaultAccounts(merchant)
    await retry('repay', () =>
      mp.methods
        .repay(new BN(gross * USDC))
        .accountsPartial({
          merchant: merchant.publicKey,
          config,
          vault,
          draw: drawOf(vault, v.drawCount.toNumber() - 1),
          shareMint: v.shareMint,
          reserve: v.reserve,
          treasury,
          merchantUsdc: ata(merchant.publicKey),
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .rpc(),
    )
    console.log(`  cycle: drew $${principal}, returned $${gross}`)
  }

  if (plan.openDraw) {
    await doDraw(plan.openDraw)
    console.log(`  open draw: $${plan.openDraw}, due in ${plan.termSecs}s`)
  }
}

async function main() {
  console.log(`admin ${admin.publicKey.toBase58()} · ${(await conn.getBalance(admin.publicKey)) / LAMPORTS_PER_SOL} SOL`)
  await ensureConfig()
  const only = process.argv[2]
  for (const plan of PLANS) {
    if (only && plan.key !== only) continue
    await runPlan(plan)
  }
  console.log(`\ndone · admin balance ${(await conn.getBalance(admin.publicKey)) / LAMPORTS_PER_SOL} SOL`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
