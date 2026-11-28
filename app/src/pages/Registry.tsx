import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useChain } from '../lib/chain'
import { useToast } from '../lib/toast'
import { reviewMerchant } from '../lib/actions'
import { fetchProfiles } from '../lib/data'
import type { MerchantStatus, ProfileView } from '../lib/data'
import { explorerAddress, vaultPda } from '../lib/program'
import { Skeleton } from '../components/ui'
import { MerchantTag, countryName, fingerprint } from '../components/merchant'
import { fmtDate, shortKey, toNum, UNIT } from '../lib/format'

type Filter = 'pending' | 'all'

export function Registry() {
  const { program, config, version, vaults } = useChain()
  const [profiles, setProfiles] = useState<ProfileView[] | null>(null)
  const [filter, setFilter] = useState<Filter>('pending')
  const me = program.provider.publicKey
  const isAdmin = !!config && !!me && config.admin.equals(me)

  useEffect(() => {
    let cancelled = false
    fetchProfiles(program)
      .then((p) => !cancelled && setProfiles(p))
      .catch(() => !cancelled && setProfiles([]))
    return () => {
      cancelled = true
    }
  }, [version, program])

  const pending = profiles?.filter((p) => p.status === 'pending') ?? []
  const rows = filter === 'pending' ? pending : profiles ?? []
  const vaultSet = useMemo(() => new Set(vaults.map((v) => v.address.toBase58())), [vaults])

  // Default to everything when nothing is waiting.
  useEffect(() => {
    if (profiles && pending.length === 0) setFilter('all')
  }, [profiles?.length, pending.length])

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Merchant registry</h1>
          <p className="lede">
            Every merchant who applied to raise capital on PoolX, and what the risk team decided. Only verified merchants can
            open a vault or draw.
          </p>
        </div>
      </div>

      <div className="summary" aria-label="Registry summary">
        {profiles === null ? (
          <Skeleton w={360} />
        ) : (
          <>
            <span>
              <b>{profiles.length}</b> registered
            </span>
            <span>
              <b>{profiles.filter((p) => p.status === 'verified').length}</b> verified
            </span>
            <span>
              <b>{pending.length}</b> waiting for review
            </span>
            {config && (
              <span className="dateline">
                Reviewer key{' '}
                <a href={explorerAddress(config.admin.toBase58())} target="_blank" rel="noreferrer">
                  {shortKey(config.admin.toBase58())}
                </a>
                {isAdmin && ' (you)'}
              </span>
            )}
          </>
        )}
      </div>

      <div className="tabs registry-tabs" role="tablist">
        <button role="tab" aria-selected={filter === 'pending'} onClick={() => setFilter('pending')}>
          Waiting for review ({pending.length})
        </button>
        <button role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>
          All merchants ({profiles?.length ?? 0})
        </button>
      </div>

      {profiles === null ? (
        <Skeleton h={160} />
      ) : rows.length === 0 ? (
        <div className="empty">
          <h2>{filter === 'pending' ? 'Nobody is waiting for review' : 'No merchants have registered yet'}</h2>
          <p>Merchants register from the merchant desk.</p>
          <Link className="btn" to="/merchant">
            Go to merchant desk
          </Link>
        </div>
      ) : (
        <div className="registry">
          {rows.map((p) => (
            <ProfileRow key={p.address.toBase58()} p={p} isAdmin={isAdmin} hasVault={vaultSet.has(vaultPda(p.acc.authority).toBase58())} />
          ))}
        </div>
      )}

      {!isAdmin && (
        <p className="hint" style={{ marginTop: 16 }}>
          Reviews are signed by the PoolX risk team's key. On this devnet demo, connect that wallet to review here, or run{' '}
          <code>scripts/review.sh</code>.
        </p>
      )}
    </div>
  )
}

type Action = { to: Exclude<MerchantStatus, 'pending'>; label: string; doing: string; done: string; cls: string }
const ACTIONS: Record<MerchantStatus, Action[]> = {
  pending: [
    { to: 'verified', label: 'Verify', doing: 'Verifying', done: 'verified', cls: 'btn' },
    { to: 'rejected', label: 'Reject', doing: 'Rejecting', done: 'not approved', cls: 'btn btn-ghost' },
  ],
  verified: [{ to: 'suspended', label: 'Suspend', doing: 'Suspending', done: 'suspended', cls: 'btn btn-ghost' }],
  suspended: [{ to: 'verified', label: 'Reinstate', doing: 'Reinstating', done: 'reinstated', cls: 'btn btn-ghost' }],
  rejected: [],
}

function ProfileRow({ p, isAdmin, hasVault }: { p: ProfileView; isAdmin: boolean; hasVault: boolean }) {
  const { program, refresh } = useChain()
  const { run } = useToast()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const a = p.acc
  const noteErr = new TextEncoder().encode(note).length > 64 ? 'Keep the note to 64 characters' : null
  const actions = ACTIONS[p.status]

  return (
    <article className="registry-row">
      <div className="registry-main">
        <div className="registry-name">
          {hasVault ? <Link to={`/vault/${vaultPda(a.authority).toBase58()}`}>{a.displayName}</Link> : a.displayName}
          <MerchantTag status={p.status} />
        </div>
        <div className="vault-sub">
          <span>
            {a.exchange} · {a.exchangeHandle}
          </span>
          <span>{countryName(a.country)}</span>
          <a href={explorerAddress(a.authority.toBase58())} target="_blank" rel="noreferrer">
            {shortKey(a.authority.toBase58())}
          </a>
        </div>
      </div>
      <dl className="registry-facts">
        <div>
          <dt>Volume / month</dt>
          <dd>${(toNum(a.monthlyVolume) / UNIT).toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>Years</dt>
          <dd>{a.yearsTrading}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{fmtDate(toNum(a.submittedAt))}</dd>
        </div>
        <div>
          <dt>Documents</dt>
          <dd>
            <code className="fingerprint" title={fingerprint(a.docsHash)}>
              {fingerprint(a.docsHash).slice(0, 10)}…
            </code>
          </dd>
        </div>
      </dl>
      {a.reviewNote && <p className="registry-note">“{a.reviewNote}”</p>}
      {isAdmin && actions.length > 0 && (
        <div className="registry-actions">
          <div className="input-wrap">
            <input aria-label={`Review note for ${a.displayName}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to the merchant (optional)" />
          </div>
          {actions.map((x) => (
            <button
              key={x.to}
              className={`${x.cls} btn-sm`}
              disabled={busy || !!noteErr}
              onClick={async () => {
                setBusy(true)
                const sig = await run(`${x.doing} ${a.displayName}`, () => reviewMerchant(program, a.authority, x.to, note.trim()), `${a.displayName}: ${x.done}`)
                setBusy(false)
                if (sig) {
                  setNote('')
                  await refresh()
                }
              }}
            >
              {x.label}
            </button>
          ))}
          {noteErr && <span className="hint hint-error">{noteErr}</span>}
        </div>
      )}
    </article>
  )
}
