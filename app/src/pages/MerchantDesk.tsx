import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { useChain } from '../lib/chain'
import { useToast } from '../lib/toast'
import { createVault, draw, registerMerchant, repay, topUpBond, updateMerchant } from '../lib/actions'
import { drawTiming, fetchProfile, tierMultiple } from '../lib/data'
import type { ProfileView, VaultView } from '../lib/data'
import { vaultPda } from '../lib/program'
import { AmountField, CapitalTape, FaucetButton, Skeleton, StatusTag, checkAmount } from '../components/ui'
import { MerchantTag, ProfileFacts, ProfileForm } from '../components/merchant'
import { fmtBps, fmtDate, fmtDuration, fmtPct, fmtPrice, fmtTerm, fmtUsd, parseUsd, toNum, UNIT } from '../lib/format'

const TERMS: [number, string][] = [
  [120, '2 minutes (demo)'],
  [3600, '1 hour'],
  [86_400, '1 day'],
  [3 * 86_400, '3 days'],
  [7 * 86_400, '7 days'],
  [30 * 86_400, '30 days'],
]
const MIN_BOND = 100 * UNIT

export function MerchantDesk() {
  const { program, canSign, vaults, loading, version } = useChain()
  const { setVisible } = useWalletModal()
  const me = program.provider.publicKey
  // undefined while loading, null when this wallet has never registered.
  const [profile, setProfile] = useState<ProfileView | null | undefined>(undefined)

  useEffect(() => {
    if (!canSign || !me) return setProfile(undefined)
    let cancelled = false
    fetchProfile(program, me)
      .then((p) => !cancelled && setProfile(p))
      .catch(() => !cancelled && setProfile(null))
    return () => {
      cancelled = true
    }
  }, [canSign, me?.toBase58(), version])

  if (!canSign || !me) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Merchant desk</h1>
            <p className="lede">
              Raise working capital for your P2P desk from backers. Register, get verified, post a bond, then draw inside
              your credit limit and repay with profit.
            </p>
          </div>
        </div>
        <div className="empty">
          <h2>Connect the wallet you trade with</h2>
          <button className="btn" onClick={() => setVisible(true)}>
            Connect wallet
          </button>
        </div>
      </div>
    )
  }

  const mine = vaults.find((v) => v.address.equals(vaultPda(me)))
  const step = !profile ? 1 : profile.status === 'verified' ? 3 : 2

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Merchant desk</h1>
          <p className="lede">
            {mine
              ? 'Draw capital for your trades, repay it with profit, and grow your limit with an on-time record.'
              : 'Raise working capital for your P2P desk from backers. Your bond stays locked; it is what backers rely on if a draw goes unpaid.'}
          </p>
        </div>
        {mine && (
          <Link className="btn btn-ghost" to={`/vault/${mine.address.toBase58()}`}>
            View public vault page
          </Link>
        )}
      </div>
      {loading || profile === undefined ? (
        <Skeleton h={200} />
      ) : mine ? (
        <MyVault v={mine} profile={profile} />
      ) : (
        <>
          <Steps current={step} />
          {!profile ? (
            <Register />
          ) : profile.status === 'verified' ? (
            <CreateVault profile={profile} />
          ) : (
            <InReview profile={profile} />
          )}
        </>
      )}
    </div>
  )
}

function Steps({ current }: { current: number }) {
  const steps = ['Register your desk', 'Get verified', 'Open your vault']
  return (
    <ol className="steps" aria-label="Onboarding">
      {steps.map((s, i) => (
        <li key={s} data-state={i + 1 < current ? 'done' : i + 1 === current ? 'current' : 'todo'} aria-current={i + 1 === current ? 'step' : undefined}>
          <span className="steps-n">{i + 1}</span> {s}
        </li>
      ))}
    </ol>
  )
}

function ChecksPanel() {
  return (
    <div className="panel">
      <h2>What the risk team checks</h2>
      <dl className="kv">
        <div>
          <dt>Your exchange merchant account</dt>
          <dd>exists and is yours</dd>
        </div>
        <div>
          <dt>Volume and completion rate</dt>
          <dd>match what you claim</dd>
        </div>
        <div>
          <dt>ID documents</dt>
          <dd>match the fingerprint</dd>
        </div>
        <div>
          <dt>Merchant agreement</dt>
          <dd>signed</dd>
        </div>
      </dl>
      <p className="note" style={{ marginTop: 16 }}>
        Only verified merchants can open a vault or draw capital. If you change your details later, draws pause until the
        team reviews them again.
      </p>
    </div>
  )
}

function Register() {
  const { program, refresh } = useChain()
  const { run } = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <div className="two-col">
      <div className="panel">
        <h2>Register your desk</h2>
        <ProfileForm
          submitLabel="Submit for review"
          busy={busy}
          onSubmit={async (d) => {
            setBusy(true)
            const sig = await run('Submitting profile', () => registerMerchant(program, d), 'Profile submitted for review')
            setBusy(false)
            if (sig) await refresh()
          }}
        />
      </div>
      <div>
        <ChecksPanel />
      </div>
    </div>
  )
}

function InReview({ profile }: { profile: ProfileView }) {
  const { program, refresh, config } = useChain()
  const { run } = useToast()
  const [editing, setEditing] = useState(profile.status === 'rejected')
  const [busy, setBusy] = useState(false)
  const isAdmin = !!config && !!program.provider.publicKey && config.admin.equals(program.provider.publicKey)

  return (
    <div className="two-col">
      <div className="panel">
        <div className="spread" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>{profile.acc.displayName}</h2>
          <MerchantTag status={profile.status} />
        </div>
        {profile.status === 'pending' && (
          <p className="note" style={{ marginBottom: 16 }}>
            Your profile is with the PoolX risk team. Once they verify it you can open your vault here.
            {isAdmin && (
              <>
                {' '}
                Your wallet is the reviewer on this network: <Link to="/registry">review it in the registry</Link>.
              </>
            )}
          </p>
        )}
        {profile.status === 'rejected' && (
          <p className="note" style={{ marginBottom: 16 }}>
            <b>Not approved{profile.acc.reviewNote ? ':' : '.'}</b> {profile.acc.reviewNote} Fix your details and resubmit.
          </p>
        )}
        {profile.status === 'suspended' && (
          <p className="note" style={{ marginBottom: 16, background: 'var(--down-wash)', color: '#5e120c' }}>
            <b>Suspended.</b> {profile.acc.reviewNote || 'Contact the risk team to be reinstated.'}
          </p>
        )}
        {editing && profile.status !== 'suspended' ? (
          <ProfileForm
            initial={profile}
            submitLabel="Resubmit for review"
            busy={busy}
            onCancel={profile.status === 'rejected' ? undefined : () => setEditing(false)}
            onSubmit={async (d) => {
              setBusy(true)
              const sig = await run('Resubmitting profile', () => updateMerchant(program, d), 'Profile resubmitted for review')
              setBusy(false)
              if (sig) {
                setEditing(false)
                await refresh()
              }
            }}
          />
        ) : (
          <div className="stack">
            <ProfileFacts p={profile} />
            {profile.status === 'pending' && (
              <button className="btn btn-ghost" onClick={() => setEditing(true)}>
                Edit details
              </button>
            )}
          </div>
        )}
      </div>
      <div>
        <ChecksPanel />
      </div>
    </div>
  )
}

function CreateVault({ profile }: { profile: ProfileView }) {
  const { program, usdc, refresh, config } = useChain()
  const { run } = useToast()
  const [name, setName] = useState(profile.acc.displayName)
  const [bond, setBond] = useState('500')
  const [fee, setFee] = useState('30')
  const [term, setTerm] = useState(7 * 86_400)
  const [busy, setBusy] = useState(false)

  const b = checkAmount(bond, {
    max: usdc ?? 0,
    maxMsg: `You have ${fmtUsd(usdc ?? 0)} test USDC. Get more first.`,
    min: MIN_BOND,
    minMsg: 'The smallest bond is $100.',
  })
  const feeNum = Number(fee)
  const feeErr = fee === '' || isNaN(feeNum) || feeNum < 0 || feeNum > 50 ? 'Between 0% and 50%' : null
  const nameBytes = new TextEncoder().encode(name.trim()).length
  const nameErr = name.trim() === '' ? null : nameBytes > 32 ? 'Keep it to 32 characters' : null
  const ok = name.trim() !== '' && !nameErr && b.units && !feeErr
  const protocolPct = (config?.protocolFeeBps ?? 1000) / 100

  return (
    <div className="two-col">
      <div className="panel">
        <div className="spread" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Open your vault</h2>
          <MerchantTag status="verified" />
        </div>
        <div className="stack">
          <div className="field">
            <label htmlFor="vname">Vault name</label>
            <div className="input-wrap">
              <input id="vname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
            </div>
            {nameErr && <span className="hint hint-error">{nameErr}</span>}
          </div>
          <AmountField
            id="bond"
            label="Bond you lock"
            value={bond}
            onChange={setBond}
            max={usdc ?? 0}
            error={b.error}
            hint={`Wallet: ${fmtUsd(usdc ?? 0)} test USDC`}
          />
          <div className="field">
            <label htmlFor="fee">Your share of profit</label>
            <div className="input-wrap">
              <input id="fee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} />
              <span className="unit">%</span>
            </div>
            {feeErr ? (
              <span className="hint hint-error">{feeErr}</span>
            ) : (
              <span className="hint">
                Of each cycle's profit: {protocolPct}% to PoolX, {feeNum}% to you, {Math.max(0, 100 - protocolPct - feeNum)}% to
                backers.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="term">Repay each draw within</label>
            <div className="input-wrap">
              <select id="term" value={term} onChange={(e) => setTerm(Number(e.target.value))}>
                {TERMS.map(([s, l]) => (
                  <option key={s} value={s}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            className="btn btn-block"
            disabled={!ok || busy}
            onClick={async () => {
              setBusy(true)
              const sig = await run(
                'Opening vault',
                () =>
                  createVault(program, {
                    name: name.trim(),
                    operatorFeeBps: Math.round(feeNum * 100),
                    termSecs: term,
                    bond: b.units!,
                  }),
                `${name.trim()} is live`,
              )
              setBusy(false)
              if (sig) await refresh()
            }}
          >
            {busy ? 'Confirming…' : 'Lock bond and open vault'}
          </button>
          {(usdc ?? 0) < MIN_BOND && (
            <div className="spread">
              <span className="hint">You need test USDC for the bond.</span>
              <FaucetButton />
            </div>
          )}
        </div>
      </div>
      <div>
        <div className="panel">
          <h2>How your limit works</h2>
          <dl className="kv">
            <div>
              <dt>Start at tier 1</dt>
              <dd>draw up to 3× bond</dd>
            </div>
            <div>
              <dt>With a {b.units ? fmtUsd(b.units) : '$500'} bond</dt>
              <dd>{fmtUsd(Number(b.units ?? BigInt(500 * UNIT)) * 3)} at once</dd>
            </div>
            <div>
              <dt>3 on-time repayments in a row</dt>
              <dd>next tier</dd>
            </div>
            <div>
              <dt>Tier 2 · 3 · 4</dt>
              <dd>4× · 6× · 8× bond</dd>
            </div>
            <div>
              <dt>A late repayment</dt>
              <dd>drops one tier</dd>
            </div>
          </dl>
          <p className="note" style={{ marginTop: 16 }}>
            Draws can only be sent to the wallet you open the vault with. If a draw is unpaid past its due date plus{' '}
            {fmtDuration(Number(config?.graceSecs ?? 120))} of grace, anyone can liquidate your bond to backers.
          </p>
        </div>
      </div>
    </div>
  )
}

function MyVault({ v, profile }: { v: VaultView; profile: ProfileView | null }) {
  const { config, now } = useChain()
  const timing = v.openDraw ? drawTiming(v.openDraw, Number(config?.graceSecs ?? 0), now) : null
  const toNextTier = v.acc.tier >= 4 ? null : 3 - v.acc.onTimeStreak
  const verified = profile?.status === 'verified'

  return (
    <>
      <div className="vault-head" style={{ marginBottom: 24 }}>
        <div>
          <h1>{v.acc.name}</h1>
          <div className="vault-meta">
            <span className="tier">Tier {v.acc.tier}</span>
            {profile && <MerchantTag status={profile.status} />}
            <span>Your fee {fmtBps(v.acc.operatorFeeBps)}</span>
            <span>Term {fmtTerm(toNum(v.acc.termSecs))}</span>
            <StatusTag v={v} />
          </div>
        </div>
        <div className="quote">
          <div className="quote-price">
            {fmtPrice(v.price)}
            <span className="quote-unit">USDC / share</span>
          </div>
          <div className="quote-chg muted">
            {toNextTier === null ? 'Top tier' : `${toNextTier} on-time ${toNextTier === 1 ? 'repayment' : 'repayments'} to tier ${v.acc.tier + 1}`}
          </div>
        </div>
      </div>

      {!verified && profile && (
        <div className="alert alert-due" role="status" style={{ marginBottom: 24 }}>
          <div>
            <strong>{profile.status === 'suspended' ? 'Draws are suspended' : 'Draws are paused while your profile is reviewed'}</strong>
            {profile.status === 'suspended'
              ? profile.acc.reviewNote || 'The risk team suspended your profile.'
              : 'You changed your details, so the risk team is checking them again.'}{' '}
            You can still repay an open draw.
          </div>
        </div>
      )}

      <section className="section">
        <h2 className="section-title">
          Your vault <span className="aside">Pool {fmtUsd(v.nav)} from backers</span>
        </h2>
        <CapitalTape v={v} big />
      </section>

      <div className="two-col">
        <div>{v.openDraw && timing ? <RepayPanel v={v} timing={timing} /> : <DrawPanel v={v} verified={verified} />}</div>
        <div>
          <BondPanel v={v} />
        </div>
      </div>
    </>
  )
}

/** Capacity meter: the draw must fit inside the credit limit and inside what backers have left idle. */
function Capacity({ v, preview }: { v: VaultView; preview: number }) {
  const limit = Math.max(v.creditLimit, 1)
  const idleCap = Math.min(v.idle, v.creditLimit)
  const over = preview > idleCap
  return (
    <div className="capacity">
      <div className="capacity-bar" role="img" aria-label={`Credit limit ${fmtUsd(v.creditLimit)}, available ${fmtUsd(idleCap)}`}>
        <div className="capacity-fill" style={{ width: `${(v.out / limit) * 100}%` }} />
        <div
          className={`capacity-preview ${over ? 'over' : ''}`}
          style={{ left: `${(v.out / limit) * 100}%`, width: `${Math.min(preview, limit) / limit * 100}%` }}
        />
        {idleCap < v.creditLimit && <div className="capacity-idle-cap" style={{ left: `${(idleCap / limit) * 100}%` }} title="Backer funds available" />}
      </div>
      <div className="capacity-scale">
        <span>$0</span>
        {idleCap < v.creditLimit && <span>Backers have {fmtUsd(v.idle)} idle</span>}
        <span>Limit {fmtUsd(v.creditLimit)} · {tierMultiple(v.acc.tier)}× bond</span>
      </div>
    </div>
  )
}

function DrawPanel({ v, verified }: { v: VaultView; verified: boolean }) {
  const { program, refresh } = useChain()
  const { run } = useToast()
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const available = Math.min(v.idle, v.creditLimit)
  const c = checkAmount(amount, {
    max: available,
    maxMsg:
      v.idle < v.creditLimit
        ? `Backers have ${fmtUsd(v.idle)} idle in your vault right now.`
        : `Your tier ${v.acc.tier} limit is ${fmtUsd(v.creditLimit)}.`,
  })
  const active = v.status === 'active'

  return (
    <div className="panel">
      <h2>Draw capital</h2>
      <div className="stack">
        <Capacity v={v} preview={c.units ? Number(c.units) : 0} />
        {!active ? (
          <p className="note">This vault is {v.status} and can't draw.</p>
        ) : !verified ? (
          <p className="note">Draws open again once the risk team verifies your profile.</p>
        ) : available === 0 ? (
          <p className="note">No backer funds are idle yet. Share your vault page so backers can deposit.</p>
        ) : (
          <>
            <AmountField id="draw" label="Amount to draw" value={amount} onChange={setAmount} max={available} error={c.error} hint={`Due back within ${fmtTerm(toNum(v.acc.termSecs))}, sent to your vault's payout wallet.`} />
            <button
              className="btn btn-block"
              disabled={!c.units || busy}
              onClick={async () => {
                setBusy(true)
                const sig = await run('Drawing capital', () => draw(program, v, c.units!), `Drew ${fmtUsd(c.units!)}. The clock is running.`)
                setBusy(false)
                if (sig) {
                  setAmount('')
                  await refresh()
                }
              }}
            >
              {busy ? 'Confirming…' : 'Draw to my wallet'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function RepayPanel({ v, timing }: { v: VaultView; timing: ReturnType<typeof drawTiming> }) {
  const { program, refresh, usdc, config } = useChain()
  const { run } = useToast()
  const principal = toNum(v.openDraw!.principal)
  const [amount, setAmount] = useState(() => (principal / UNIT).toString())
  const [trades, setTrades] = useState('')
  const [volume, setVolume] = useState('')
  const [busy, setBusy] = useState(false)

  const c = checkAmount(amount, {
    max: Number.MAX_SAFE_INTEGER,
    maxMsg: '',
    min: principal,
    minMsg: `Return at least the ${fmtUsd(principal)} you drew.`,
  })
  const gross = c.units ? Number(c.units) : 0
  const profit = Math.max(0, gross - principal)
  const protocolFee = Math.floor((profit * (config?.protocolFeeBps ?? 1000)) / 10_000)
  const myFee = Math.floor((profit * v.acc.operatorFeeBps) / 10_000)
  const toBackers = profit - protocolFee - myFee
  const youPay = gross - myFee
  const short = (usdc ?? 0) < youPay
  const late = timing.secsToDue < 0

  const tradeCount = trades.trim() === '' ? 0 : Number(trades)
  const tradesErr =
    trades.trim() !== '' && (!Number.isInteger(tradeCount) || tradeCount < 0 || tradeCount > 4_294_967_295)
      ? 'Enter a whole number of trades'
      : profit > 0 && tradeCount === 0
        ? 'A profitable cycle needs at least one completed trade'
        : null
  const vol = volume.trim() === '' ? 0n : parseUsd(volume)
  const volErr = vol === null ? 'Enter an amount like 12000' : null
  const spread = vol && vol > 0n && profit > 0 ? profit / Number(vol) : null
  const reportOk = !tradesErr && !volErr

  return (
    <div className="panel">
      <h2>Repay draw #{toNum(v.openDraw!.index) + 1}</h2>
      <div className="stack">
        <dl className="kv">
          <div>
            <dt>Principal</dt>
            <dd>{fmtUsd(principal)}</dd>
          </div>
          <div>
            <dt>Drawn</dt>
            <dd>{fmtDate(toNum(v.openDraw!.drawnAt))}</dd>
          </div>
          <div>
            <dt>{late ? 'Overdue by' : 'Due in'}</dt>
            <dd className={late ? 'down' : timing.state === 'dueSoon' ? '' : undefined} style={timing.state === 'dueSoon' ? { color: 'var(--due)' } : undefined}>
              {fmtDuration(Math.abs(timing.secsToDue))}
            </dd>
          </div>
        </dl>
        {late && (
          <p className="note" style={{ background: 'var(--down-wash)', color: '#5e120c' }}>
            {timing.state === 'liquidatable'
              ? 'Past the grace period: anyone can liquidate your bond now. Repay immediately to keep it.'
              : `Repaying late drops you one tier. Liquidation opens in ${fmtDuration(timing.secsToLiquidatable)}.`}
          </p>
        )}
        <AmountField
          id="repay"
          label="Total you made back (principal + profit)"
          value={amount}
          onChange={setAmount}
          error={c.error}
        />

        <fieldset className="report">
          <legend>Trading report</legend>
          <div className="form-pair">
            <div className="field">
              <label htmlFor="trades">Completed P2P trades</label>
              <div className="input-wrap">
                <input id="trades" inputMode="numeric" value={trades} onChange={(e) => setTrades(e.target.value)} placeholder="0" />
              </div>
            </div>
            <AmountField id="volume" label="USDC volume traded" value={volume} onChange={setVolume} error={volErr} />
          </div>
          {tradesErr ? (
            <span className="hint hint-error">{tradesErr}</span>
          ) : (
            <span className="hint">
              Recorded on this draw for backers to see
              {spread !== null ? `: ${fmtPct(spread, false)} earned per dollar traded` : ''}.
            </span>
          )}
        </fieldset>

        {c.units && (
          <dl className="kv">
            <div>
              <dt>Profit this cycle</dt>
              <dd className="up">{fmtUsd(profit)}</dd>
            </div>
            <div>
              <dt>PoolX fee</dt>
              <dd>{fmtUsd(protocolFee)}</dd>
            </div>
            <div>
              <dt>You keep</dt>
              <dd>{fmtUsd(myFee)}</dd>
            </div>
            <div>
              <dt>Backers earn</dt>
              <dd className="up">{fmtUsd(toBackers)}</dd>
            </div>
            <div className="total">
              <dt>Leaves your wallet</dt>
              <dd>{fmtUsd(youPay)}</dd>
            </div>
          </dl>
        )}
        {short && c.units && (
          <span className="hint hint-error">
            Your wallet has {fmtUsd(usdc ?? 0)}. On devnet you can top up with test USDC to simulate trading profit.
          </span>
        )}
        <button
          className="btn btn-block"
          disabled={!c.units || busy || short || !reportOk}
          onClick={async () => {
            setBusy(true)
            const sig = await run(
              'Repaying',
              () => repay(program, v, c.units!, { trades: tradeCount, volume: vol ?? 0n }),
              `Repaid. Backers earned ${fmtUsd(toBackers)}.`,
            )
            setBusy(false)
            if (sig) await refresh()
          }}
        >
          {busy ? 'Confirming…' : `Repay ${c.units ? fmtUsd(youPay) : ''}`}
        </button>
        {short && <FaucetButton />}
      </div>
    </div>
  )
}

function BondPanel({ v }: { v: VaultView }) {
  const { program, refresh, usdc } = useChain()
  const { run } = useToast()
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const c = checkAmount(amount, { max: usdc ?? 0, maxMsg: `You have ${fmtUsd(usdc ?? 0)} test USDC.` })
  const newLimit = c.units ? ((toNum(v.acc.bondAmount) + Number(c.units)) * tierMultiple(v.acc.tier)) : null

  return (
    <div className="panel">
      <h2>Bond</h2>
      <div className="stack">
        <dl className="kv">
          <div>
            <dt>Locked</dt>
            <dd>{fmtUsd(v.bondHeld)}</dd>
          </div>
          <div>
            <dt>Credit limit</dt>
            <dd>{fmtUsd(v.creditLimit)}</dd>
          </div>
        </dl>
        {v.status !== 'defaulted' && (
          <>
            <AmountField
              id="bondtop"
              label="Add to bond"
              value={amount}
              onChange={setAmount}
              max={usdc ?? 0}
              error={c.error}
              hint={newLimit ? `Raises your limit to ${fmtUsd(newLimit)}.` : 'A bigger bond raises your limit at every tier.'}
            />
            <button
              className="btn btn-ghost btn-block"
              disabled={!c.units || busy}
              onClick={async () => {
                setBusy(true)
                const sig = await run('Adding to bond', () => topUpBond(program, v, c.units!), 'Bond increased')
                setBusy(false)
                if (sig) {
                  setAmount('')
                  await refresh()
                }
              }}
            >
              {busy ? 'Confirming…' : 'Lock more bond'}
            </button>
          </>
        )}
        <p className="hint">Bonds can't be withdrawn while backers are in the vault.</p>
      </div>
    </div>
  )
}
