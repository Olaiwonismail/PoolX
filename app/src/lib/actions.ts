import { BN } from '@anchor-lang/core'
import { PublicKey, SystemProgram } from '@solana/web3.js'
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
} from '@solana/spl-token'
import {
  ata,
  bondPda,
  configPda,
  drawPda,
  positionPda,
  reservePda,
  sharesPda,
  treasuryPda,
  usdcMintPda,
  vaultPda,
} from './program'
import type { PoolxProgram } from './program'
import type { VaultView } from './data'
import { toNum } from './format'

const bn = (v: bigint | number) => new BN(v.toString())

function me(program: PoolxProgram): PublicKey {
  return program.provider.publicKey!
}

const ensureUsdcAta = (program: PoolxProgram) => {
  const owner = me(program)
  return createAssociatedTokenAccountIdempotentInstruction(owner, ata(owner, usdcMintPda()), owner, usdcMintPda())
}

export async function faucet(program: PoolxProgram, amount: bigint) {
  const user = me(program)
  return program.methods
    .faucet(bn(amount))
    .accountsPartial({
      user,
      config: configPda(),
      usdcMint: usdcMintPda(),
      userUsdc: ata(user, usdcMintPda()),
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export async function createVault(
  program: PoolxProgram,
  args: { name: string; operatorFeeBps: number; termSecs: number; bond: bigint },
) {
  const merchant = me(program)
  const vault = vaultPda(merchant)
  return program.methods
    .createVault(args.name, args.operatorFeeBps, bn(args.termSecs), bn(args.bond))
    .accountsPartial({
      merchant,
      config: configPda(),
      vault,
      shareMint: sharesPda(vault),
      reserve: reservePda(vault),
      bondReserve: bondPda(vault),
      usdcMint: usdcMintPda(),
      merchantUsdc: ata(merchant, usdcMintPda()),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .preInstructions([ensureUsdcAta(program)])
    .rpc()
}

export async function topUpBond(program: PoolxProgram, v: VaultView, amount: bigint) {
  const merchant = me(program)
  return program.methods
    .topUpBond(bn(amount))
    .accountsPartial({
      merchant,
      vault: v.address,
      bondReserve: v.acc.bondReserve,
      merchantUsdc: ata(merchant, usdcMintPda()),
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc()
}

export async function deposit(program: PoolxProgram, v: VaultView, amount: bigint) {
  const backer = me(program)
  return program.methods
    .deposit(bn(amount))
    .accountsPartial({
      backer,
      vault: v.address,
      shareMint: v.acc.shareMint,
      reserve: v.acc.reserve,
      backerUsdc: ata(backer, usdcMintPda()),
      backerShares: ata(backer, v.acc.shareMint),
      position: positionPda(v.address, backer),
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export async function withdraw(program: PoolxProgram, v: VaultView, shares: bigint) {
  const backer = me(program)
  return program.methods
    .withdraw(bn(shares))
    .accountsPartial({
      backer,
      vault: v.address,
      shareMint: v.acc.shareMint,
      reserve: v.acc.reserve,
      backerUsdc: ata(backer, usdcMintPda()),
      backerShares: ata(backer, v.acc.shareMint),
      position: positionPda(v.address, backer),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .preInstructions([ensureUsdcAta(program)])
    .rpc()
}

export async function draw(program: PoolxProgram, v: VaultView, amount: bigint) {
  const merchant = me(program)
  return program.methods
    .draw(bn(amount))
    .accountsPartial({
      merchant,
      vault: v.address,
      draw: drawPda(v.address, toNum(v.acc.drawCount)),
      reserve: v.acc.reserve,
      payout: v.acc.payout,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export async function repay(program: PoolxProgram, v: VaultView, grossReturned: bigint) {
  const merchant = me(program)
  return program.methods
    .repay(bn(grossReturned))
    .accountsPartial({
      merchant,
      config: configPda(),
      vault: v.address,
      draw: drawPda(v.address, toNum(v.acc.drawCount) - 1),
      shareMint: v.acc.shareMint,
      reserve: v.acc.reserve,
      treasury: treasuryPda(),
      merchantUsdc: ata(merchant, usdcMintPda()),
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc()
}

export async function liquidate(program: PoolxProgram, v: VaultView) {
  return program.methods
    .liquidate()
    .accountsPartial({
      keeper: me(program),
      config: configPda(),
      vault: v.address,
      draw: drawPda(v.address, toNum(v.acc.drawCount) - 1),
      shareMint: v.acc.shareMint,
      reserve: v.acc.reserve,
      bondReserve: v.acc.bondReserve,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc()
}

/** Turn Anchor / wallet errors into one sentence a person can act on. */
export function explainError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  const anchor = /Error Message: ([^.]+)\./.exec(msg)
  if (anchor) return anchor[1] + '.'
  if (/User rejected|rejected the request/i.test(msg)) return 'You cancelled the request in your wallet.'
  if (/insufficient funds|insufficient lamports|0x1\b/i.test(msg))
    return 'Not enough balance. Get test USDC, or devnet SOL for fees.'
  if (/Blockhash not found|block height exceeded/i.test(msg)) return 'The network was slow and the request expired. Try again.'
  if (/429|Too Many Requests/i.test(msg)) return 'The public devnet RPC is rate-limiting us. Wait a few seconds and try again.'
  return msg.length > 160 ? msg.slice(0, 160) + '…' : msg
}
