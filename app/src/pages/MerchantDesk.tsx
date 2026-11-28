import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { useChain } from '../lib/chain'
import { useToast } from '../lib/toast'
import { createVault, draw, repay, topUpBond } from '../lib/actions'
import { drawTiming, tierMultiple } from '../lib/data'
import type { VaultView } from '../lib/data'
import { vaultPda } from '../lib/program'
import { AmountField, CapitalTape, FaucetButton, Skeleton, StatusTag, checkAmount } from '../components/ui'
import { fmtBps, fmtDate, fmtDuration, fmtPrice, fmtTerm, fmtUsd, toNum, UNIT } from '../lib/format'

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
  const { program, canSign, vaults, loading } = useChain()
  const { setVisible } = useWalletModal()
  const me = program.provider.publicKey

  if (!canSign || !me) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Merchant desk</h1>
            <p className="lede">
              Raise working capital for your P2P desk from backers. You post a bond, draw inside your credit limit, and repay
              with profit.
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
      {loading ? <Skeleton h={200} /> : mine ? <MyVault v={mine} /> : <CreateVault />}
    </div>
  )
}

function CreateVault() {
  const { program, usdc, refresh, config } = useChain()
  const { run } = useToast()
  const [name, setName] = useState('')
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
        <h2>Open your vault</h2>
        <div className="stack">
          <div className="field">
            <label htmlFor="vname">Desk name</label>
            <div className="input-wrap">
              <input id="vname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Surulere P2P Desk" maxLength={40} />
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

function MyVault({ v }: { v: VaultView }) {
  const { config, now } = useChain()
  const timing = v.openDraw ? drawTiming(v.openDraw, Number(config?.graceSecs ?? 0), now) : null
  const toNextTier = v.acc.tier >= 4 ? null : 3 - v.acc.onTimeStreak

  return (
    <>
      <div className="vault-head" style={{ marginBottom: 24 }}>
        <div>
          <h1>{v.acc.name}</h1>
          <div className="vault-meta">
            <span className="tier">Tier {v.acc.tier}</span>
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

      <section className="section">
        <h2 className="section-title">
          Your vault <span className="aside">Pool {fmtUsd(v.nav)} from backers</span>
        </h2>
        <CapitalTape v={v} big />
      </section>

      <div className="two-col">
        <div>{v.openDraw && timing ? <RepayPanel v={v} timing={timing} /> : <DrawPanel v={v} />}</div>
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

function DrawPanel({ v }: { v: VaultView }) {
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
          disabled={!c.units || busy || short}
          onClick={async () => {
            setBusy(true)
            const sig = await run('Repaying', () => repay(program, v, c.units!), `Repaid. Backers earned ${fmtUsd(toBackers)}.`)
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
