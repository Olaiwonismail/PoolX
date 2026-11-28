import { AnchorProvider, Program } from '@anchor-lang/core'
import { Connection, Keypair, PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js'
import { getAssociatedTokenAddressSync } from '@solana/spl-token'
import idl from '../idl/poolx.json'
import type { Poolx } from '../idl/poolx'

export const PROGRAM_ID = new PublicKey(idl.address)
export const RPC_URL: string = import.meta.env.VITE_RPC_URL ?? 'https://api.devnet.solana.com'
export const CLUSTER = 'devnet'

const enc = (s: string) => new TextEncoder().encode(s)
const pda = (seeds: Uint8Array[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0]

export const configPda = () => pda([enc('config')])
export const usdcMintPda = () => pda([enc('test_usdc')])
export const treasuryPda = () => pda([enc('treasury')])
export const vaultPda = (merchant: PublicKey) => pda([enc('vault'), merchant.toBytes()])
export const merchantPda = (authority: PublicKey) => pda([enc('merchant'), authority.toBytes()])
export const sharesPda = (vault: PublicKey) => pda([enc('shares'), vault.toBytes()])
export const reservePda = (vault: PublicKey) => pda([enc('reserve'), vault.toBytes()])
export const bondPda = (vault: PublicKey) => pda([enc('bond'), vault.toBytes()])
export const positionPda = (vault: PublicKey, backer: PublicKey) =>
  pda([enc('position'), vault.toBytes(), backer.toBytes()])
export const drawPda = (vault: PublicKey, index: number) => {
  const le = new Uint8Array(8)
  new DataView(le.buffer).setBigUint64(0, BigInt(index), true)
  return pda([enc('draw'), vault.toBytes(), le])
}

export const ata = (owner: PublicKey, mint: PublicKey) => getAssociatedTokenAddressSync(mint, owner, true)

/** The wallet shape AnchorProvider takes (the browser adapter's AnchorWallet fits it). */
export type Wallet = {
  publicKey: PublicKey
  signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T>
  signAllTransactions<T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]>
}

/** Read-only wallet so pages can load chain data before anyone connects. */
class ReadonlyWallet implements Wallet {
  payer = Keypair.generate()
  publicKey = this.payer.publicKey
  async signTransaction<T extends Transaction | VersionedTransaction>(): Promise<T> {
    throw new Error('Connect a wallet to sign')
  }
  async signAllTransactions<T extends Transaction | VersionedTransaction>(): Promise<T[]> {
    throw new Error('Connect a wallet to sign')
  }
}

export type PoolxProgram = Program<Poolx>

export function makeProgram(connection: Connection, wallet?: Wallet): PoolxProgram {
  const provider = new AnchorProvider(
    connection,
    (wallet ?? new ReadonlyWallet()) as ConstructorParameters<typeof AnchorProvider>[1],
    { commitment: 'confirmed' },
  )
  return new Program<Poolx>(idl as Poolx, provider)
}

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=${CLUSTER}`
export const explorerAddress = (a: string) => `https://explorer.solana.com/address/${a}?cluster=${CLUSTER}`
