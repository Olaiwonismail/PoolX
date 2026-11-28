import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { useChain } from '../lib/chain'
import { fetchPositions } from '../lib/data'
import type { Position } from '../lib/data'
import { FaucetButton, Skeleton, StatusTag } from '../components/ui'
import { fmtPct, fmtPrice, fmtUsd } from '../lib/format'

export function Portfolio() {
  const { program, canSign, vaults, version, usdc } = useChain()
  const { setVisible } = useWalletModal()
  const navigate = useNavigate()
  const [positions, setPositions] = useState<Position[] | null>(null)
  const me = program.provider.publicKey

  useEffect(() => {
    if (!canSign || !me || vaults.length === 0) {
      setPositions(canSign && vaults.length === 0 ? [] : null)
      return
    }
    let cancelled = false
    fetchPositions(program, me, vaults)
      .then((p) => !cancelled && setPositions(p))
      .catch(() => !cancelled && setPositions([]))
    return () => {
      cancelled = true
    }
  }, [canSign, me?.toBase58(), version])

  if (!canSign) {
    return (
      <div className="page">
        <div className="page-head">
          <h1>Portfolio</h1>
        </div>
        <div className="empty">
          <h2>Connect a wallet to see your positions</h2>
          <p>Use Phantom, Solflare or Backpack switched to devnet.</p>
          <button className="btn" onClick={() => setVisible(true)}>
            Connect wallet
          </button>
        </div>
      </div>
    )
  }

  const total = positions?.reduce((s, p) => s + p.value, 0) ?? 0
  const known = positions?.filter((p) => p.netDeposited !== null) ?? []
  const gain = known.reduce((s, p) => s + (p.value - (p.netDeposited ?? 0)), 0)

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Portfolio</h1>
          <p className="lede">What your shares are worth now, and what they have earned since you deposited.</p>
        </div>
      </div>

      <div className="summary">
        {positions === null ? (
          <Skeleton w={360} />
        ) : (
          <>
            <span>
              <b>{fmtUsd(total)}</b> in {positions.length} {positions.length === 1 ? 'vault' : 'vaults'}
            </span>
            <span>
              <b className={gain > 0 ? 'up' : gain < 0 ? 'down' : undefined}>
                {gain >= 0 ? '+' : '−'}
                {fmtUsd(Math.abs(gain))}
              </b>{' '}
              earned
            </span>
            <span>
              <b>{fmtUsd(usdc ?? 0)}</b> test USDC in wallet
            </span>
          </>
        )}
      </div>

      {positions !== null && positions.length === 0 ? (
        <div className="empty" style={{ marginTop: 24 }}>
          <h2>You haven't backed a vault yet</h2>
          <p>Pick a merchant whose record you trust and deposit test USDC.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link className="btn" to="/">
              Browse vaults
            </Link>
            <FaucetButton />
          </div>
        </div>
      ) : (
        <table className="quotes positions">
          <thead>
            <tr>
              <th>Vault</th>
              <th>Share price</th>
              <th>Shares</th>
              <th>Value</th>
              <th>Earned</th>
              <th style={{ textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {positions === null
              ? [0, 1].map((i) => (
                  <tr key={i}>
                    {[0, 1, 2, 3, 4, 5].map((j) => (
                      <td key={j}>
                        <Skeleton w={80} />
                      </td>
                    ))}
                  </tr>
                ))
              : positions.map((p) => {
                  const earned = p.netDeposited === null ? null : p.value - p.netDeposited
                  const href = `/vault/${p.vault.address.toBase58()}`
                  return (
                    <tr key={href} onClick={() => navigate(href)}>
                      <td data-col="name">
                        <Link className="vault-name" to={href} onClick={(e) => e.stopPropagation()}>
                          {p.vault.acc.name}
                        </Link>
                      </td>
                      <td data-col="price">
                        <div className="price">{fmtPrice(p.vault.price)}</div>
                      </td>
                      <td data-col="shares">{(p.shares / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                      <td data-col="value">
                        <b>{fmtUsd(p.value)}</b>
                      </td>
                      <td data-col="earned" className={earned === null ? 'muted' : earned >= 0 ? 'up' : 'down'}>
                        {earned === null
                          ? 'History unavailable'
                          : `${earned >= 0 ? '+' : '−'}${fmtUsd(Math.abs(earned))}${
                              p.netDeposited ? ` (${fmtPct(earned / p.netDeposited)})` : ''
                            }`}
                      </td>
                      <td data-col="status" style={{ textAlign: 'left' }}>
                        <StatusTag v={p.vault} />
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      )}
    </div>
  )
}
