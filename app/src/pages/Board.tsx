import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useChain } from '../lib/chain'
import type { VaultView } from '../lib/data'
import { CheckIcon, Skeleton, SortIcon, StatusTag } from '../components/ui'
import { fmtPct, fmtPrice, fmtUsd } from '../lib/format'

type SortKey = 'name' | 'price' | 'pool' | 'record'

const sorters: Record<SortKey, (a: VaultView, b: VaultView) => number> = {
  name: (a, b) => a.acc.name.localeCompare(b.acc.name),
  price: (a, b) => a.price - b.price,
  pool: (a, b) => a.nav - b.nav,
  record: (a, b) => a.acc.onTimeCycles - b.acc.onTimeCycles || b.acc.defaults - a.acc.defaults,
}

/** The board's one job: help a backer pick a vault. Detail lives on the vault page. */
export function Board() {
  const { vaults, loading, config, error } = useChain()
  const navigate = useNavigate()
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'pool', dir: 'desc' })

  const rows = useMemo(() => {
    const s = [...vaults].sort(sorters[sort.key])
    return sort.dir === 'desc' ? s.reverse() : s
  }, [vaults, sort])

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
          <p className="lede">Back a verified P2P merchant with USDC. Their bond is locked on-chain; their profit raises your share price.</p>
        </div>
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
        <table className="quotes board">
          <thead>
            <tr>
              <th>{head('name', 'Vault')}</th>
              <th>{head('price', 'Share price')}</th>
              <th>{head('pool', 'Pool')}</th>
              <th>{head('record', 'Record')}</th>
              <th style={{ textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              [0, 1, 2].map((i) => (
                <tr key={i}>
                  {[160, 60, 70, 60, 80].map((w, j) => (
                    <td key={j}>
                      <Skeleton w={w} />
                    </td>
                  ))}
                </tr>
              ))}
            {rows.map((v) => {
              const chg = v.price - 1
              const href = `/vault/${v.address.toBase58()}`
              const verified = v.profile?.status === 'verified'
              return (
                <tr key={v.address.toBase58()} onClick={() => navigate(href)}>
                  <td data-col="name">
                    <Link className="vault-name" to={href} onClick={(e) => e.stopPropagation()}>
                      {v.acc.name}
                    </Link>
                    {v.profile && (
                      <div className="vault-sub">
                        <span className={verified ? 'verified-mark' : 'down'}>
                          {verified && <CheckIcon />}
                          {v.profile.acc.exchange}
                          {!verified && ` · ${v.profile.status === 'pending' ? 'in review' : v.profile.status}`}
                        </span>
                      </div>
                    )}
                  </td>
                  <td data-col="price">
                    <div className="price">{fmtPrice(v.price)}</div>
                    {chg !== 0 && <div className={`chg ${chg > 0 ? 'up' : 'down'}`}>{fmtPct(chg)}</div>}
                  </td>
                  <td data-col="pool">{fmtUsd(v.nav)}</td>
                  <td data-col="record">
                    {v.acc.cyclesCompleted === 0 && v.acc.defaults === 0 ? (
                      <span className="muted">New</span>
                    ) : v.acc.defaults > 0 ? (
                      <span className="down">
                        {v.acc.defaults} {v.acc.defaults === 1 ? 'default' : 'defaults'}
                      </span>
                    ) : (
                      <>
                        {v.acc.onTimeCycles} of {v.acc.cyclesCompleted} on time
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
      )}

      {!loading && config && vaults.length === 0 && (
        <div className="empty" style={{ marginTop: 24 }}>
          <h2>No vaults yet</h2>
          <p>Verified merchants open a vault by posting a bond.</p>
          <Link className="btn" to="/merchant">
            Go to merchant desk
          </Link>
        </div>
      )}
    </div>
  )
}
