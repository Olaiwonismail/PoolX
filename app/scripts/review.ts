/**
 * Risk-team review from the terminal, signed by the config admin (the Solana CLI wallet).
 *   cd app && node scripts/review.ts                         list profiles waiting for review
 *   cd app && node scripts/review.ts <merchant-wallet> verified|rejected|suspended [note]
 *   cd app && node scripts/review.ts --set-admin <wallet>     hand the admin role to another wallet
 */
import { AnchorProvider, Program, Wallet } from '@anchor-lang/core'
import { Connection, Keypair, PublicKey } from '@solana/web3.js'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import idl from '../src/idl/poolx.json' with { type: 'json' }
import type { Poolx } from '../src/idl/poolx.ts'

const conn = new Connection(process.env.RPC_URL ?? 'https://api.devnet.solana.com', 'confirmed')
const PROGRAM_ID = new PublicKey(idl.address)
const pda = (seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0]
const admin = Keypair.fromSecretKey(
  Uint8Array.from(
    JSON.parse(readFileSync(process.env.ADMIN_KEYPAIR ?? join(homedir(), '.config/solana/id.json'), 'utf8')),
  ),
)
const program = new Program<Poolx>(idl as Poolx, new AnchorProvider(conn, new Wallet(admin), { commitment: 'confirmed' }))
const config = pda([Buffer.from('config')])

const [target, status, ...noteParts] = process.argv.slice(2)

if (!target) {
  const all = await program.account.merchantProfile.all()
  const pending = all.filter((p) => 'pending' in p.account.status)
  console.log(`${pending.length} waiting for review (of ${all.length} profiles)`)
  for (const p of pending) {
    const a = p.account
    console.log(
      `  ${a.authority.toBase58()}  ${a.displayName} · ${a.exchange} ${a.exchangeHandle} · ${a.country} · ` +
        `$${(a.monthlyVolume.toNumber() / 1e6).toLocaleString()}/mo · ${a.yearsTrading}y`,
    )
  }
} else if (target === '--set-admin') {
  const next = new PublicKey(status)
  await program.methods.setAdmin(next).accountsPartial({ admin: admin.publicKey, config }).rpc()
  console.log(`admin is now ${next.toBase58()}`)
} else {
  if (!['verified', 'rejected', 'suspended'].includes(status)) {
    console.error('status must be verified, rejected or suspended')
    process.exit(1)
  }
  const profile = pda([Buffer.from('merchant'), new PublicKey(target).toBuffer()])
  const sig = await program.methods
    .reviewMerchant({ [status]: {} } as never, noteParts.join(' '))
    .accountsPartial({ admin: admin.publicKey, config, profile })
    .rpc()
  console.log(`${target}: ${status} (${sig.slice(0, 16)}…)`)
}
