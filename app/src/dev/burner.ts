/**
 * Dev-only test wallet, for clicking through flows in a browser that has no wallet extension.
 * Off unless you opt in: run `localStorage.setItem('poolx-burner', '1')` in the console and reload.
 * The key lives in this browser's localStorage in plain text, so only ever fund it with devnet SOL.
 */
import { UnsafeBurnerWalletAdapter } from '@solana/wallet-adapter-unsafe-burner'
import { Keypair } from '@solana/web3.js'

const KEY = 'poolx-burner-key'

/** The stock burner makes a new key on every connect; this one keeps it across reloads. */
export class DevBurnerWalletAdapter extends UnsafeBurnerWalletAdapter {
  async connect() {
    const saved = localStorage.getItem(KEY)
    const kp = saved ? Keypair.fromSecretKey(Uint8Array.from(JSON.parse(saved) as number[])) : Keypair.generate()
    if (!saved) localStorage.setItem(KEY, JSON.stringify(Array.from(kp.secretKey)))
    ;(this as unknown as { _keypair: Keypair })._keypair = kp
    this.emit('connect', kp.publicKey)
  }
}
