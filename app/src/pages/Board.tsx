import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useChain } from '../lib/chain'
import type { VaultView } from '../lib/data'
import { CapitalTape, CheckIcon, Skeleton, SortIcon, StatusTag } from '../components/ui'
import { fmtPct, fmtPrice, fmtUsd, shortKey, toNum } from '../lib/format'

type SortKey = 'name' | 'price' | 'pool' | 'record'

const sorters: Record<SortKey, (a: VaultView, b: VaultView) => number> = {
  name: (a, b) => a.acc.name.localeCompare(b.acc.name),
  price: (a, b) => a.price - b.price,
  pool: (a, b) => a.nav - b.nav,
  record: (a, b) => a.acc.onTimeCycles - b.acc.onTimeCycles || b.acc.defaults - a.acc.defaults,
}

export function Board() {
  const { vaults, loading, config, error, version } = useChain()
  const navigate = useNavigate()
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'pool', dir: 'desc' })

  const rows = useMemo(() => {
    const s = [...vaults].sort(sorters[sort.key])
    return sort.dir === 'desc' ? s.reverse() : s
  }, [vaults, sort])

  const totals = useMemo(() => {
    const t = { pool: 0, out: 0, bond: 0, paid: 0 }
    for (const v of vaults) {
      t.pool += v.nav
      t.out += v.out
      t.bond += v.bondHeld
      t.paid += toNum(v.acc.totalBackerProfit)
    }
    return t
  }, [vaults])

  const head = (key: SortKey, label: string) => (
    <button
      data-active={sort.key === key}
      onClick={() => setSort((s) => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))}
      aria-label={`Sort by ${label}`}
    >
      {label} <SortIcon dir={sort.key === key ? sort.dir : null} />
    </button>
  )

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Vaults</h1>
          <p className="lede">
            Back a verified P2P merchant with USDC. Their bond stays locked on-chain, they can only draw a multiple of it,
            and the profit they return raises your share price.
          </p>
          <p className="hint" style={{ marginTop: 8 }}>
            Devnet demo: these desks are test merchants trading test USDC. No real money moves.
          </p>
        </div>
        <Link className="btn btn-ghost" to="/merchant">
          Open a merchant vault
        </Link>
      </div>

      {error && !loading && (
        <div className="alert" role="alert">
          <div>
            <strong>Can't reach devnet right now</strong>
            {error.slice(0, 140)}
          </div>
        </div>
      )}

      {!loading && !config && !error && (
        <div className="empty">
          <h2>PoolX isn't set up on this network yet</h2>
          <p>Run the seed script to initialise the program and create demo vaults.</p>
        </div>
      )}

      {(loading || config) && (
        <>
          <div className="summary" aria-label="Market summary">
            {loading ? (
              <Skeleton w={420} />
            ) : (
              <>
                <span>
                  <b>{vaults.length}</b> {vaults.length === 1 ? 'vault' : 'vaults'}
                </span>
                <span>
                  <b>{fmtUsd(totals.pool)}</b> backed
                </span>
                <span className="out-figure">
                  <b>{fmtUsd(totals.out)}</b> out with merchants
                </span>
                <span>
                  <b>{fmtUsd(totals.bond)}</b> in locked bonds
                </span>
                <span>
                  <b>{fmtUsd(totals.paid)}</b> profit paid to backers
                </span>
                <span className="dateline" key={version}>
                  Prices as at{' '}
                  {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })}
                </span>
              </>
            )}
          </div>

          <table className="quotes">
            <thead>
              <tr>
                <th>{head('name', 'Vault')}</th>
                <th>{head('price', 'Share price')}</th>
                <th>{head('pool', 'Pool')}</th>
                <th>Where the money is</th>
                <th>{head('record', 'Record')}</th>
                <th style={{ textAlign: 'left' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [0, 1, 2].map((i) => (
                  <tr key={i}>
                    <td>
                      <Skeleton w={160} />
                    </td>
                    <td>
                      <Skeleton w={60} />
                    </td>
                    <td>
                      <Skeleton w={70} />
                    </td>
                    <td>
                      <Skeleton />
                    </td>
                    <td>
                      <Skeleton w={60} />
                    </td>
                    <td>
                      <Skeleton w={120} />
                    </td>
                  </tr>
                ))}
              {rows.map((v) => {
                const chg = v.price - 1
                const href = `/vault/${v.address.toBase58()}`
                return (
                  <tr key={v.address.toBase58()} onClick={() => navigate(href)}>
                    <td data-col="name">
                      <Link className="vault-name" to={href} onClick={(e) => e.stopPropagation()}>
                        {v.acc.name}
                      </Link>
                      <div className="vault-sub">
                        <span className="tier">T{v.acc.tier}</span>
                        {v.profile ? (
                          <span className={v.profile.status === 'verified' ? 'verified-mark' : 'down'}>
                            {v.profile.status === 'verified' ? <CheckIcon /> : null}
                            {v.profile.acc.exchange} · {v.profile.acc.exchangeHandle}
                            {v.profile.status !== 'verified' && ` (${v.profile.status === 'pending' ? 'in review' : v.profile.status})`}
                          </span>
                        ) : (
                          <span>{shortKey(v.acc.merchant.toBase58())}</span>
                        )}
                      </div>
                    </td>
                    <td data-col="price">
                      <div className="price">{fmtPrice(v.price)}</div>
                      <div className={`chg ${chg > 0 ? 'up' : chg < 0 ? 'down' : 'muted'}`}>
                        {chg === 0 ? 'unchanged' : fmtPct(chg)}
                      </div>
                    </td>
                    <td data-col="pool">{fmtUsd(v.nav)}</td>
                    <td data-col="tape" className="cell-tape">
                      <CapitalTape v={v} />
                    </td>
                    <td data-col="record">
                      {v.acc.cyclesCompleted === 0 && v.acc.defaults === 0 ? (
                        <span className="muted">New</span>
                      ) : (
                        <>
                          <span className="up">{v.acc.onTimeCycles}</span> on time
                          {v.acc.lateCycles > 0 && <span className="muted"> · {v.acc.lateCycles} late</span>}
                          {v.acc.defaults > 0 && <span className="down"> · {v.acc.defaults} default</span>}
                        </>
                      )}
                    </td>
                    <td data-col="status" style={{ textAlign: 'left' }}>
                      <StatusTag v={v} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {!loading && config && vaults.length === 0 && (
            <div className="empty" style={{ marginTop: 24 }}>
              <h2>No vaults yet</h2>
              <p>Merchants open a vault by posting a bond. Backers can deposit once one is live.</p>
              <Link className="btn" to="/merchant">
                Open the first vault
              </Link>
            </div>
          )}

          {!loading && vaults.length > 0 && (
            <p className="hint" style={{ marginTop: 16 }}>
              Share prices start at 1.0000 USDC. Bar key: <b style={{ color: 'var(--ink-2)' }}>tan</b> is idle and
              withdrawable, <b style={{ color: 'var(--out)' }}>indigo</b> is out with the merchant, the black block is the
              merchant's locked bond.
            </p>
          )}
        </>
      )}
    </div>
  )
}
