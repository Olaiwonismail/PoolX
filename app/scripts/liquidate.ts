/**
 * Keeper: liquidate every PoolX draw that is past due + grace. Anyone can run this; it needs
 * no special authority. Uses the same accounts as the app's "Liquidate bond to backers" button.
 *   cd app && node scripts/liquidate.ts [vault-address]
 */
import { AnchorProvider, Program, Wallet } from '@anchor-lang/core'
import { Connection, Keypair, PublicKey } from '@solana/web3.js'
import { TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import idl from '../src/idl/poolx.json' with { type: 'json' }
import type { Poolx } from '../src/idl/poolx.ts'

const conn = new Connection(process.env.RPC_URL ?? 'https://api.devnet.solana.com', 'confirmed')
const PROGRAM_ID = new PublicKey(idl.address)
const pda = (seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0]
const keeper = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync(join(homedir(), '.config/solana/id.json'), 'utf8'))),
)
const program = new Program<Poolx>(idl as Poolx, new AnchorProvider(conn, new Wallet(keeper), { commitment: 'confirmed' }))

const config = await program.account.config.fetch(pda([Buffer.from('config')]))
const grace = config.graceSecs.toNumber()
const only = process.argv[2]
const now = Math.floor(Date.now() / 1000)

for (const { publicKey: vault, account: v } of await program.account.vault.all()) {
  if (only && vault.toBase58() !== only) continue
  if (!v.openDraw) continue
  const le = Buffer.alloc(8)
  le.writeBigUInt64LE(BigInt(v.drawCount.toNumber() - 1))
  const draw = pda([Buffer.from('draw'), vault.toBuffer(), le])
  const d = await program.account.draw.fetch(draw)
  const wait = d.dueAt.toNumber() + grace - now
  if (wait >= 0) {
    console.log(`${v.name}: not liquidatable for another ${wait + 1}s`)
    continue
  }
  const sig = await program.methods
    .liquidate()
    .accountsPartial({
      keeper: keeper.publicKey,
      config: pda([Buffer.from('config')]),
      vault,
      draw,
      shareMint: v.shareMint,
      reserve: v.reserve,
      bondReserve: v.bondReserve,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc()
  const after = await program.account.vault.fetch(vault)
  const d2 = await program.account.draw.fetch(draw)
  console.log(
    `${v.name}: liquidated (${sig.slice(0, 16)}…) recovered $${d2.recovered.toNumber() / 1e6}, ` +
      `loss $${after.totalLosses.toNumber() / 1e6}, price after ${(d2.priceAfter.toNumber() / 1e9).toFixed(4)}`,
  )
}
