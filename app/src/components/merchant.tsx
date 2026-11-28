import { useState } from 'react'
import type { MerchantStatus, ProfileView } from '../lib/data'
import type { MerchantDetails } from '../lib/actions'
import { fmtDate, parseUsd, toNum, UNIT } from '../lib/format'

const STATUS: Record<MerchantStatus, [string, string]> = {
  pending: ['Under review', 'tag-due'],
  verified: ['Verified merchant', 'tag-open'],
  rejected: ['Not approved', 'tag-muted'],
  suspended: ['Suspended', 'tag-down'],
}

export function MerchantTag({ status }: { status: MerchantStatus }) {
  const [label, cls] = STATUS[status]
  return <span className={`tag ${cls}`}>{label}</span>
}

export const EXCHANGES = ['Binance', 'Bybit', 'OKX', 'KuCoin', 'Bitget']
export const COUNTRIES: [string, string][] = [
  ['NG', 'Nigeria'],
  ['GH', 'Ghana'],
  ['KE', 'Kenya'],
  ['ZA', 'South Africa'],
  ['UG', 'Uganda'],
  ['CM', 'Cameroon'],
]
const countryName = (c: string) => COUNTRIES.find(([k]) => k === c)?.[1] ?? c

export function fingerprint(bytes: ArrayLike<number>) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** SHA-256 over every file's name, size and bytes, in name order. Runs locally; nothing is uploaded. */
async function hashFiles(files: File[]): Promise<Uint8Array> {
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name))
  const parts: BlobPart[] = []
  for (const f of sorted) parts.push(`${f.name}\n${f.size}\n`, await f.arrayBuffer())
  const all = await new Blob(parts).arrayBuffer()
  return new Uint8Array(await crypto.subtle.digest('SHA-256', all))
}

const bytesLen = (s: string) => new TextEncoder().encode(s).length

/** Register or edit a merchant profile. */
export function ProfileForm(props: {
  initial?: ProfileView | null
  submitLabel: string
  busy: boolean
  onSubmit: (d: MerchantDetails) => void
  onCancel?: () => void
}) {
  const { initial, submitLabel, busy, onSubmit, onCancel } = props
  const a = initial?.acc
  const knownExchange = a ? EXCHANGES.includes(a.exchange) : true
  const knownCountry = a ? COUNTRIES.some(([k]) => k === a.country) : true

  const [name, setName] = useState(a?.displayName ?? '')
  const [exchange, setExchange] = useState(a ? (knownExchange ? a.exchange : 'other') : 'Bybit')
  const [otherExchange, setOtherExchange] = useState(a && !knownExchange ? a.exchange : '')
  const [handle, setHandle] = useState(a?.exchangeHandle ?? '')
  const [country, setCountry] = useState(a ? (knownCountry ? a.country : 'other') : 'NG')
  const [otherCountry, setOtherCountry] = useState(a && !knownCountry ? a.country : '')
  const [volume, setVolume] = useState(a ? String(toNum(a.monthlyVolume) / UNIT) : '')
  const [years, setYears] = useState(a ? String(a.yearsTrading) : '')
  const [docs, setDocs] = useState<{ count: number; hash: Uint8Array } | null>(
    a ? { count: 0, hash: Uint8Array.from(a.docsHash) } : null,
  )
  const [hashing, setHashing] = useState(false)

  const ex = (exchange === 'other' ? otherExchange : exchange).trim()
  const cc = (country === 'other' ? otherCountry : country).trim().toUpperCase()
  const vol = parseUsd(volume)
  const yrs = years.trim() === '' ? null : Number(years)

  const errors = {
    name: name.trim() && bytesLen(name.trim()) > 32 ? 'Keep it to 32 characters' : null,
    exchange: ex && bytesLen(ex) > 16 ? 'Keep it to 16 characters' : null,
    handle: handle.trim() && bytesLen(handle.trim()) > 32 ? 'Keep it to 32 characters' : null,
    country: cc && !/^[A-Z]{2}$/.test(cc) ? 'Use the two-letter code, like NG' : null,
    volume: volume.trim() && vol === null ? 'Enter an amount like 150000' : null,
    years: years.trim() && (yrs === null || !Number.isInteger(yrs) || yrs < 0 || yrs > 50) ? 'Whole years, 0 to 50' : null,
  }
  const complete = name.trim() && ex && handle.trim() && /^[A-Z]{2}$/.test(cc) && vol !== null && yrs !== null && docs
  const ok = complete && Object.values(errors).every((e) => !e)

  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="pname">Desk name</label>
        <div className="input-wrap">
          <input id="pname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Surulere P2P Desk" maxLength={40} />
        </div>
        {errors.name ? <span className="hint hint-error">{errors.name}</span> : <span className="hint">What backers see on the vault board.</span>}
      </div>

      <div className="form-pair">
        <div className="field">
          <label htmlFor="pexchange">Exchange you trade on</label>
          <div className="input-wrap">
            <select id="pexchange" value={exchange} onChange={(e) => setExchange(e.target.value)}>
              {EXCHANGES.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
              <option value="other">Other</option>
            </select>
          </div>
          {exchange === 'other' && (
            <div className="input-wrap" style={{ marginTop: 6 }}>
              <input aria-label="Exchange name" value={otherExchange} onChange={(e) => setOtherExchange(e.target.value)} placeholder="Exchange name" />
            </div>
          )}
          {errors.exchange && <span className="hint hint-error">{errors.exchange}</span>}
        </div>
        <div className="field">
          <label htmlFor="phandle">Your merchant name there</label>
          <div className="input-wrap">
            <input id="phandle" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="As shown on your P2P ads" />
          </div>
          {errors.handle && <span className="hint hint-error">{errors.handle}</span>}
        </div>
      </div>

      <div className="form-pair">
        <div className="field">
          <label htmlFor="pcountry">Country</label>
          <div className="input-wrap">
            <select id="pcountry" value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
              <option value="other">Other</option>
            </select>
          </div>
          {country === 'other' && (
            <div className="input-wrap" style={{ marginTop: 6 }}>
              <input aria-label="Country code" value={otherCountry} onChange={(e) => setOtherCountry(e.target.value)} placeholder="Two-letter code" maxLength={2} />
            </div>
          )}
          {errors.country && <span className="hint hint-error">{errors.country}</span>}
        </div>
        <div className="field">
          <label htmlFor="pyears">Years trading P2P</label>
          <div className="input-wrap">
            <input id="pyears" inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value)} placeholder="0" />
          </div>
          {errors.years && <span className="hint hint-error">{errors.years}</span>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="pvolume">Your P2P volume per month</label>
        <div className="input-wrap">
          <input id="pvolume" inputMode="decimal" value={volume} onChange={(e) => setVolume(e.target.value)} placeholder="0" />
          <span className="unit">USDC</span>
        </div>
        {errors.volume ? (
          <span className="hint hint-error">{errors.volume}</span>
        ) : (
          <span className="hint">The risk team checks this against your exchange history.</span>
        )}
      </div>

      <div className="field">
        <label htmlFor="pdocs">Verification documents</label>
        <label className="file-drop" htmlFor="pdocs">
          <input
            id="pdocs"
            type="file"
            multiple
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? [])
              if (files.length === 0) return
              setHashing(true)
              setDocs({ count: files.length, hash: await hashFiles(files) })
              setHashing(false)
            }}
          />
          <span className="file-drop-title">
            {hashing
              ? 'Fingerprinting…'
              : docs
                ? docs.count > 0
                  ? `${docs.count} ${docs.count === 1 ? 'file' : 'files'} fingerprinted`
                  : 'Documents on file'
                : 'Choose files'}
          </span>
          <span className="hint">
            ID, proof of address, and a screenshot of your exchange merchant profile. The files stay on your device: PoolX
            stores only their SHA-256 fingerprint on-chain, and the risk team checks the files you send them against it.
          </span>
          {docs && <code className="fingerprint">{fingerprint(docs.hash).slice(0, 32)}…</code>}
        </label>
      </div>

      <div className="row">
        <button
          className="btn"
          disabled={!ok || busy || hashing}
          onClick={() =>
            onSubmit({
              displayName: name.trim(),
              exchange: ex,
              exchangeHandle: handle.trim(),
              country: cc,
              monthlyVolume: vol!,
              yearsTrading: yrs!,
              docsHash: docs!.hash,
            })
          }
        >
          {busy ? 'Confirming…' : submitLabel}
        </button>
        {onCancel && (
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}

/** Read-only view of what a merchant submitted and what the risk team decided. */
export function ProfileFacts({ p }: { p: ProfileView }) {
  const a = p.acc
  return (
    <dl className="kv">
      <div>
        <dt>Status</dt>
        <dd>
          <MerchantTag status={p.status} />
        </dd>
      </div>
      <div>
        <dt>Exchange</dt>
        <dd>
          {a.exchange} · {a.exchangeHandle}
        </dd>
      </div>
      <div>
        <dt>Country</dt>
        <dd>{countryName(a.country)}</dd>
      </div>
      <div>
        <dt>Monthly P2P volume</dt>
        <dd>${(toNum(a.monthlyVolume) / UNIT).toLocaleString('en-US')}</dd>
      </div>
      <div>
        <dt>Years trading</dt>
        <dd>{a.yearsTrading}</dd>
      </div>
      <div>
        <dt>Submitted</dt>
        <dd>{fmtDate(toNum(a.submittedAt))}</dd>
      </div>
      {toNum(a.reviewedAt) > 0 && (
        <div>
          <dt>Last reviewed</dt>
          <dd>{fmtDate(toNum(a.reviewedAt))}</dd>
        </div>
      )}
      <div>
        <dt>Documents</dt>
        <dd>
          <code className="fingerprint">{fingerprint(a.docsHash).slice(0, 16)}…</code>
        </dd>
      </div>
    </dl>
  )
}

export { countryName }
