import { useState } from 'react'
import type { ReactNode } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import type { VaultView } from '../lib/data'
import { drawTiming } from '../lib/data'
import { fmtDuration, fmtUsd, parseUsd, shortKey, UNIT } from '../lib/format'
import { useChain } from '../lib/chain'
import { useToast } from '../lib/toast'
import { faucet } from '../lib/actions'

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1c1714" />
      <rect x="6" y="19" width="6" height="7" fill="#f3dccb" />
      <rect x="13" y="13" width="6" height="13" fill="#f3dccb" />
      <rect x="20" y="7" width="6" height="19" fill="#c69a7d" />
    </svg>
  )
}

export function WalletButton() {
  const { publicKey, disconnect, connecting } = useWallet()
  const { setVisible } = useWalletModal()
  if (!publicKey) {
    return (
      <button className="btn btn-sm" onClick={() => setVisible(true)} disabled={connecting}>
        {connecting ? 'Connecting…' : 'Connect wallet'}
      </button>
    )
  }
  return (
    <button className="btn btn-sm" onClick={() => void disconnect()} title="Disconnect">
      {shortKey(publicKey.toBase58())}
    </button>
  )
}

export function FaucetButton({ amount = 5_000, variant = 'ghost' }: { amount?: number; variant?: 'ghost' | 'solid' }) {
  const { program, canSign, refresh, config } = useChain()
  const { run } = useToast()
  const { setVisible } = useWalletModal()
  const [busy, setBusy] = useState(false)
  if (config && !config.faucetEnabled) return null
  return (
    <button
      className={`btn btn-sm ${variant === 'ghost' ? 'btn-ghost' : ''}`}
      disabled={busy}
      onClick={async () => {
        if (!canSign) return setVisible(true)
        setBusy(true)
        const sig = await run(
          'Getting test USDC',
          () => faucet(program, BigInt(amount * UNIT)),
          `${fmtUsd(amount * UNIT)} test USDC added to your wallet`,
        )
        setBusy(false)
        if (sig) await refresh()
      }}
    >
      Get test USDC
    </button>
  )
}

export function StatusTag({ v }: { v: VaultView }) {
  const { config, now } = useChain()
  if (v.status === 'defaulted') return <span className="tag tag-down">Defaulted</span>
  if (v.status === 'frozen') return <span className="tag tag-muted">Frozen by risk team</span>
  if (v.openDraw) {
    const t = drawTiming(v.openDraw, Number(config?.graceSecs ?? 0), now)
    if (t.state === 'liquidatable') return <span className="tag tag-down">Overdue · can be liquidated</span>
    if (t.state === 'overdue') return <span className="tag tag-down">Overdue {fmtDuration(-t.secsToDue)}</span>
    if (t.state === 'dueSoon') return <span className="tag tag-due">Due in {fmtDuration(t.secsToDue)}</span>
    return <span className="tag tag-out">Out with merchant · due in {fmtDuration(t.secsToDue)}</span>
  }
  return <span className="tag tag-open">Open for deposits</span>
}

/** The signature: where every dollar in the vault sits, as one ruled tape. Bond stands apart, locked. */
export function CapitalTape({ v, big = false }: { v: VaultView; big?: boolean }) {
  const pool = v.idle + v.out
  const bondWidth = pool > 0 ? Math.max(0.06, Math.min(0.4, v.bondHeld / (pool + v.bondHeld))) : 0.25
  return (
    <div className={`tape ${big ? 'tape-big' : ''}`}>
      <div
        className={`tape-bar ${big ? 'tall' : ''}`}
        role="img"
        aria-label={`Idle ${fmtUsd(v.idle)}, out with merchant ${fmtUsd(v.out)}, bond locked ${fmtUsd(v.bondHeld)}`}
      >
        <div className="tape-pool">
          {pool === 0 ? null : (
            <>
              <div className="tape-seg tape-idle" style={{ flexGrow: v.idle }} />
              <div className="tape-seg tape-out" style={{ flexGrow: v.out }} />
            </>
          )}
        </div>
        <div className="tape-bond" style={{ flexBasis: `${bondWidth * 100}%` }} />
      </div>
      {big && (
        <div className="tape-legend">
          <span>
            <i style={{ background: 'var(--idle)' }} /> Idle <b>{fmtUsd(v.idle)}</b>
          </span>
          <span>
            <i style={{ background: 'var(--out)' }} /> Out with merchant <b>{fmtUsd(v.out)}</b>
          </span>
          <span>
            <LockIcon /> Bond, locked <b>{fmtUsd(v.bondHeld)}</b>
          </span>
        </div>
      )}
    </div>
  )
}

export function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ArrowLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SortIcon({ dir }: { dir: 'asc' | 'desc' | null }) {
  return (
    <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true">
      <path d="M4.5 0L8.5 4H0.5z" fill="currentColor" opacity={dir === 'asc' ? 1 : 0.3} />
      <path d="M4.5 11L0.5 7h8z" fill="currentColor" opacity={dir === 'desc' ? 1 : 0.3} />
    </svg>
  )
}

export function AmountField(props: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  max?: number
  maxLabel?: string
  unit?: string
  hint?: ReactNode
  error?: string | null
}) {
  const { id, label, value, onChange, max, maxLabel, unit = 'USDC', hint, error } = props
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
        <span className="unit">{unit}</span>
        {max !== undefined && (
          <button type="button" className="max" onClick={() => onChange((Math.floor(max) / UNIT).toString())}>
            {maxLabel ?? 'Max'}
          </button>
        )}
      </div>
      {error ? <span className="hint hint-error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

/** Validate a typed amount against limits; returns base units or an error message. */
export function checkAmount(
  s: string,
  limits: { max: number; maxMsg: string; min?: number; minMsg?: string },
): { units: bigint | null; error: string | null } {
  if (s.trim() === '') return { units: null, error: null }
  const u = parseUsd(s)
  if (u === null) return { units: null, error: 'Enter an amount like 250 or 99.50' }
  if (u === 0n) return { units: null, error: 'Enter more than zero' }
  if (limits.min !== undefined && u < BigInt(Math.floor(limits.min)))
    return { units: null, error: limits.minMsg ?? 'Amount is too small' }
  if (u > BigInt(Math.floor(limits.max))) return { units: null, error: limits.maxMsg }
  return { units: u, error: null }
}

export function Skeleton({ w = '100%', h = 14 }: { w?: string | number; h?: number }) {
  return <div className="skeleton" style={{ width: w, height: h }} />
}
