import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAnchorWallet, useConnection } from '@solana/wallet-adapter-react'
import { makeProgram } from './program'
import type { PoolxProgram } from './program'
import { fetchConfig, fetchVaults, usdcBalance } from './data'
import type { ConfigAccount, VaultView } from './data'

interface ChainState {
  program: PoolxProgram
  /** True when a wallet is connected and can sign. */
  canSign: boolean
  config: ConfigAccount | null
  vaults: VaultView[]
  usdc: number | null
  sol: number | null
  loading: boolean
  error: string | null
  /** Bumps on every refresh so pages can reload their own data. */
  version: number
  refresh: () => Promise<void>
  now: number
}

const Ctx = createContext<ChainState | null>(null)

export function ChainProvider({ children }: { children: ReactNode }) {
  const { connection } = useConnection()
  const wallet = useAnchorWallet()
  const program = useMemo(() => makeProgram(connection, wallet), [connection, wallet])

  const [config, setConfig] = useState<ConfigAccount | null>(null)
  const [vaults, setVaults] = useState<VaultView[]>([])
  const [usdc, setUsdc] = useState<number | null>(null)
  const [sol, setSol] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [now, setNow] = useState(() => Date.now() / 1000)
  const inflight = useRef<Promise<void> | null>(null)

  const refresh = useCallback(async () => {
    if (inflight.current) return inflight.current
    const run = (async () => {
      try {
        const [cfg, vs] = await Promise.all([fetchConfig(program), fetchVaults(program)])
        setConfig(cfg)
        setVaults(vs.sort((a, b) => b.nav - a.nav))
        if (wallet) {
          const [u, lamports] = await Promise.all([
            usdcBalance(connection, wallet.publicKey),
            connection.getBalance(wallet.publicKey),
          ])
          setUsdc(u)
          setSol(lamports / 1e9)
        } else {
          setUsdc(null)
          setSol(null)
        }
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
        setVersion((v) => v + 1)
        inflight.current = null
      }
    })()
    inflight.current = run
    return run
  }, [program, connection, wallet])

  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => void refresh(), 20_000)
    return () => window.clearInterval(id)
  }, [refresh])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() / 1000), 1000)
    return () => window.clearInterval(id)
  }, [])

  const value: ChainState = {
    program,
    canSign: !!wallet,
    config,
    vaults,
    usdc,
    sol,
    loading,
    error,
    version,
    refresh,
    now,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useChain() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useChain outside ChainProvider')
  return c
}
