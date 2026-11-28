import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PublicKey } from '@solana/web3.js'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { useChain } from '../lib/chain'
import { useToast } from '../lib/toast'
import { deposit, liquidate, withdraw } from '../lib/actions'
import { drawTiming, enumKey, fetchDraws, priceSeries, tierMultiple, tokenBalance } from '../lib/data'
import type { DrawAccount, DrawStatus, PricePoint, VaultView } from '../lib/data'
import { ata, explorerAddress } from '../lib/program'
import { AmountField, ArrowLeft, CapitalTape, FaucetButton, Skeleton, StatusTag, checkAmount } from '../components/ui'
import { PriceChart } from '../components/PriceChart'
import { MerchantTag, ProfileFacts } from '../components/merchant'
import {
  fmtBps,
  fmtDate,
  fmtDuration,
  fmtPct,
  fmtPrice,
  fmtTerm,
  fmtUsd,
  shortKey,
  toNum,
} from '../lib/format'

export function VaultPage() {
  const { address } = useParams()
  const { vaults, loading, program, version, now, config } = useChain()
  const key = useMemo(() => {
    try {
      return new PublicKey(address ?? '')
    } catch {
      return null
    }
  }, [address])
  const v = vaults.find((x) => key && x.address.equals(key))

  const [series, setSeries] = useState<PricePoint[] | null>(null)
  const [draws, setDraws] = useState<{ key: PublicKey; acc: DrawAccount }[] | null>(null)
  const drawCount = v ? toNum(v.acc.drawCount) : 0
  const createdAt = v ? toNum(v.acc.createdAt) : 0

  useEffect(() => {
    if (!key || !v) return
    let cancelled = false
    fetchDraws(program, key, drawCount)
      .then((d) => {
        if (cancelled) return
        setDraws(d)
        setSeries(priceSeries(d, createdAt))
      })
      .catch((e) => {
        console.warn('draw history unavailable', e)
        if (cancelled) return
        setDraws([])
        setSeries([{ time: createdAt, price: 1, kind: 'start' }])
      })
    return () => {
      cancelled = true
    }
    // Reload history whenever chain data refreshes (after a transaction or the periodic poll).
  }, [key?.toBase58(), drawCount, version, program])

  if (loading) {
    return (
      <div className="page">
        <Skeleton w={240} h={34} />
        <div style={{ height: 24 }} />
        <Skeleton h={180} />
      </div>
    )
  }
  if (!v) {
    return (
      <div className="page">
        <div className="empty">
          <h2>No vault at this address</h2>
          <p>It may be on another network, or the link is incomplete.</p>
          <Link className="btn" to="/">
            See all vaults
          </Link>
        </div>
      </div>
    )
  }

  const chg = v.price - 1
  const timing = v.openDraw ? drawTiming(v.openDraw, Number(config?.graceSecs ?? 0), now) : null
  const onTimeRate = v.acc.cyclesCompleted > 0 ? v.acc.onTimeCycles / v.acc.cyclesCompleted : null
  const grossProfit = toNum(v.acc.totalBackerProfit) + toNum(v.acc.totalOperatorFees) + toNum(v.acc.totalProtocolFees)
  const volume = toNum(v.acc.totalVolume)

  return (
    <div className="page">
      <Link to="/" className="backlink">
        <ArrowLeft /> All vaults
      </Link>

      <div className="vault-head">
        <div>
          <h1>{v.acc.name}</h1>
          <div className="vault-meta">
            <span className="tier">Tier {v.acc.tier}</span>
            {v.profile && <MerchantTag status={v.profile.status} />}
            {v.profile && (
              <span>
                {v.profile.acc.exchange} · {v.profile.acc.exchangeHandle}
              </span>
            )}
            <span>
              Wallet{' '}
              <a href={explorerAddress(v.acc.merchant.toBase58())} target="_blank" rel="noreferrer">
                {shortKey(v.acc.merchant.toBase58(), 5)}
              </a>
            </span>
            <span>Keeps {fmtBps(v.acc.operatorFeeBps)} of profit</span>
            <span>Draw term {fmtTerm(toNum(v.acc.termSecs))}</span>
            <StatusTag v={v} />
          </div>
        </div>
        <div className="quote">
          <div className="quote-price">
            {fmtPrice(v.price)}
            <span className="quote-unit">USDC / share</span>
          </div>
          <div className={`quote-chg ${chg > 0 ? 'up' : chg < 0 ? 'down' : 'muted'}`}>
            {chg === 0 ? 'Unchanged since start' : `${fmtPct(chg)} since start`}
          </div>
        </div>
      </div>

      {timing && v.openDraw && <DrawAlert v={v} draw={v.openDraw} state={timing.state} secsToDue={timing.secsToDue} secsToLiq={timing.secsToLiquidatable} />}

      <div className="vault-grid">
        <div>
          <section className="section" style={{ marginTop: 8 }}>
            <h2 className="section-title">
              Where the money is <span className="aside">Pool {fmtUsd(v.nav)}</span>
            </h2>
            <CapitalTape v={v} big />
          </section>

          <section className="section">
            <h2 className="section-title">
              Share price <span className="aside">moves only when a draw closes</span>
            </h2>
            {series ? <PriceChart points={series} /> : <Skeleton h={200} />}
          </section>

          <section className="section">
            <h2 className="section-title">Track record</h2>
            <dl className="facts">
              <Fact label="Cycles completed" value={String(v.acc.cyclesCompleted)} />
              <Fact
                label="On time"
                value={onTimeRate === null ? 'No cycles yet' : `${v.acc.onTimeCycles} (${Math.round(onTimeRate * 100)}%)`}
              />
              <Fact label="Late" value={String(v.acc.lateCycles)} />
              <Fact label="Defaults" value={String(v.acc.defaults)} tone={v.acc.defaults > 0 ? 'down' : undefined} />
              <Fact label="Total drawn" value={fmtUsd(v.acc.totalDrawn)} />
              <Fact label="Profit to backers" value={fmtUsd(v.acc.totalBackerProfit)} tone="up" />
              <Fact label="Merchant's fees" value={fmtUsd(v.acc.totalOperatorFees)} />
              <Fact label="Losses written off" value={fmtUsd(v.acc.totalLosses)} tone={toNum(v.acc.totalLosses) > 0 ? 'down' : undefined} />
              <Fact label="Trades reported" value={toNum(v.acc.totalTrades).toLocaleString('en-US')} />
              <Fact label="Volume reported" value={fmtUsd(volume, { compact: true })} />
              <Fact label="Earned per $ traded" value={volume > 0 ? fmtPct(grossProfit / volume, false) : '–'} />
              <Fact label="Gross profit" value={fmtUsd(grossProfit)} />
            </dl>
            <p className="hint" style={{ marginTop: 10 }}>
              Trades and volume are the merchant's own report at each repayment. The program records them; exchange
              attestations would confirm them.
            </p>
          </section>

          <section className="section">
            <h2 className="section-title">
              Draws <span className="aside">{drawCount} total</span>
            </h2>
            {draws === null ? (
              <Skeleton h={80} />
            ) : draws.length === 0 ? (
              <p className="muted">This merchant hasn't drawn any capital yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="history">
                  <thead>
                    <tr>
                      <th>Draw</th>
                      <th>Principal</th>
                      <th className="hide-sm-cell">Drawn</th>
                      <th>Returned</th>
                      <th>Profit</th>
                      <th className="hide-sm-cell">Reported</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draws.map((d) => (
                      <DrawRow key={d.key.toBase58()} d={d.acc} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside>
          <BackerPanel v={v} />
          {v.profile && (
            <div className="panel">
              <h2>The merchant</h2>
              <ProfileFacts p={v.profile} />
              <p className="hint" style={{ marginTop: 12 }}>
                Checked by the PoolX risk team before the vault opened. If the merchant changes these details, their draws
                pause until the team reviews them again.
              </p>
            </div>
          )}
          <div className="panel">
            <h2>Risk, plainly</h2>
            {v.status === 'defaulted' ? (
              <div className="stack" style={{ gap: 10, fontSize: 14, color: 'var(--ink-2)' }}>
                <p>
                  This merchant missed a repayment. Their bond was paid into the pool for backers, and{' '}
                  <b style={{ color: 'var(--down)' }}>{fmtUsd(v.acc.totalLosses)}</b> that the bond didn't cover was written
                  off in the share price.
                </p>
                <p>The vault takes no new deposits. Backers can withdraw what is left at the current price.</p>
              </div>
            ) : (
            <div className="stack" style={{ gap: 10, fontSize: 14, color: 'var(--ink-2)' }}>
              <p>
                The merchant trades your capital off-chain on P2P exchanges. If they don't repay, their locked bond of{' '}
                <b style={{ color: 'var(--ink)' }}>{fmtUsd(v.bondHeld)}</b> goes to backers first. Losses beyond the bond
                fall on backers.
              </p>
              <p>
                At tier {v.acc.tier} they can have at most{' '}
                <b style={{ color: 'var(--ink)' }}>{fmtUsd(v.creditLimit)}</b> out at once ({tierMultiple(v.acc.tier)}× bond),
                and only to their whitelisted account.
              </p>
            </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  )
}

const RESULT: Record<DrawStatus, [string, string]> = {
  open: ['Open', 'tag-out'],
  repaid: ['Repaid on time', 'tag-open'],
  repaidLate: ['Repaid late', 'tag-due'],
  defaulted: ['Liquidated', 'tag-down'],
}

function DrawRow({ d }: { d: DrawAccount }) {
  const status = enumKey<DrawStatus>(d.status)
  const [label, cls] = RESULT[status]
  const principal = toNum(d.principal)
  return (
    <tr>
      <td>#{toNum(d.index) + 1}</td>
      <td>{fmtUsd(principal)}</td>
      <td className="hide-sm-cell muted">{fmtDate(toNum(d.drawnAt))}</td>
      <td>{status === 'open' ? '–' : status === 'defaulted' ? fmtUsd(d.recovered) : fmtUsd(d.returned)}</td>
      <td className={status === 'defaulted' ? 'down' : 'up'}>
        {status === 'open'
          ? '–'
          : status === 'defaulted'
            ? `−${fmtUsd(principal - toNum(d.recovered))}`
            : `+${fmtUsd(d.grossProfit)} (${fmtPct(toNum(d.grossProfit) / principal, false)})`}
      </td>
      <td className="hide-sm-cell muted">
        {status === 'open' || status === 'defaulted'
          ? '–'
          : `${d.trades} trades · ${fmtUsd(d.volume, { compact: true })}`}
      </td>
      <td>
        <span className={`tag ${cls}`}>{label}</span>
      </td>
    </tr>
  )
}

function DrawAlert(props: {
  v: VaultView
  draw: DrawAccount
  state: 'ok' | 'dueSoon' | 'overdue' | 'liquidatable'
  secsToDue: number
  secsToLiq: number
}) {
  const { v, draw, state, secsToDue, secsToLiq } = props
  const { program, canSign, refresh } = useChain()
  const { run } = useToast()
  const { setVisible } = useWalletModal()
  const [busy, setBusy] = useState(false)
  const principal = toNum(draw.principal)

  if (state === 'liquidatable') {
    return (
      <div className="alert" role="alert">
        <div>
          <strong>This draw is overdue and can be liquidated</strong>
          {fmtUsd(principal)} was due {fmtDuration(-secsToDue)} ago. Anyone can move the merchant's{' '}
          {fmtUsd(Math.min(v.bondHeld, principal))} bond into the pool for backers. No admin needed.
        </div>
        <button
          className="btn btn-danger"
          disabled={busy}
          onClick={async () => {
            if (!canSign) return setVisible(true)
            setBusy(true)
            const sig = await run('Liquidating bond', () => liquidate(program, v), 'Bond moved to backers')
            setBusy(false)
            if (sig) await refresh()
          }}
        >
          Liquidate bond to backers
        </button>
      </div>
    )
  }
  if (state === 'overdue') {
    return (
      <div className="alert" role="alert">
        <div>
          <strong>Repayment is overdue</strong>
          {fmtUsd(principal)} was due {fmtDuration(-secsToDue)} ago. If it isn't repaid in {fmtDuration(secsToLiq)}, anyone
          can liquidate the bond.
        </div>
      </div>
    )
  }
  return (
    <div className={`alert ${state === 'dueSoon' ? 'alert-due' : 'alert-out'}`}>
      <div>
        <strong>
          {fmtUsd(principal)} is out with the merchant
        </strong>
        Drawn {fmtDate(toNum(draw.drawnAt))}, due back in {fmtDuration(secsToDue)}. That part of the pool can't be withdrawn
        until it's repaid.
      </div>
    </div>
  )
}

function BackerPanel({ v }: { v: VaultView }) {
  const { program, canSign, usdc, refresh, version } = useChain()
  const { run } = useToast()
  const { setVisible } = useWalletModal()
  const [tab, setTab] = useState<'deposit' | 'withdraw'>('deposit')
  const [amount, setAmount] = useState('')
  const [shares, setShares] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const me = program.provider.publicKey

  useEffect(() => {
    if (!canSign || !me) return setShares(null)
    tokenBalance(program.provider.connection, ata(me, v.acc.shareMint)).then(setShares).catch(() => setShares(0))
  }, [canSign, me?.toBase58(), v.acc.shareMint.toBase58(), version])

  const myValue = shares !== null ? shares * v.price : 0
  const withdrawableValue = Math.min(myValue, v.idle)
  const canDeposit = v.status === 'active'

  const dep = checkAmount(amount, {
    max: usdc ?? 0,
    maxMsg: `You have ${fmtUsd(usdc ?? 0)} test USDC. Get more with the button below.`,
  })
  const wd = checkAmount(amount, {
    max: withdrawableValue + 1,
    maxMsg:
      withdrawableValue < myValue
        ? `Only ${fmtUsd(withdrawableValue)} is idle right now; the rest is out with the merchant.`
        : `Your position is worth ${fmtUsd(myValue)}.`,
  })
  const check = tab === 'deposit' ? dep : wd
  const sharesOut = dep.units ? Number(dep.units) / v.price : 0

  async function submit() {
    if (!canSign) return setVisible(true)
    if (!check.units) return
    setBusy(true)
    let sig: string | null
    if (tab === 'deposit') {
      sig = await run('Depositing', () => deposit(program, v, check.units!), `Deposited ${fmtUsd(check.units)} into ${v.acc.name}`)
    } else {
      // Convert dollars to shares; when withdrawing everything, burn the exact share balance.
      const wantAll = Number(check.units) >= myValue - 1
      const burn = wantAll && shares ? BigInt(Math.floor(shares)) : BigInt(Math.floor(Number(check.units) / v.price))
      sig = await run('Withdrawing', () => withdraw(program, v, burn), `Withdrew about ${fmtUsd(check.units)}`)
    }
    setBusy(false)
    if (sig) {
      setAmount('')
      await refresh()
    }
  }

  return (
    <div className="panel">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'deposit'} onClick={() => { setTab('deposit'); setAmount('') }}>
          Deposit
        </button>
        <button role="tab" aria-selected={tab === 'withdraw'} onClick={() => { setTab('withdraw'); setAmount('') }}>
          Withdraw
        </button>
      </div>

      {canSign && (
        <dl className="kv" style={{ marginBottom: 16 }}>
          <div>
            <dt>Your position</dt>
            <dd>{shares === null ? '…' : fmtUsd(myValue)}</dd>
          </div>
          <div>
            <dt>Shares</dt>
            <dd>{shares === null ? '…' : (shares / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}</dd>
          </div>
          {tab === 'withdraw' && (
            <div>
              <dt>Withdrawable now</dt>
              <dd>{fmtUsd(withdrawableValue)}</dd>
            </div>
          )}
        </dl>
      )}

      {tab === 'deposit' && !canDeposit ? (
        <p className="note">
          {v.status === 'defaulted'
            ? 'This vault defaulted, so it no longer takes deposits. Existing backers can still withdraw what is left.'
            : 'The risk team froze this vault. It takes no deposits until it is reactivated.'}
        </p>
      ) : (
        <div className="stack">
          <AmountField
            id="amount"
            label={tab === 'deposit' ? 'Amount to deposit' : 'Amount to withdraw'}
            value={amount}
            onChange={setAmount}
            max={canSign ? (tab === 'deposit' ? usdc ?? 0 : withdrawableValue) : undefined}
            error={check.error}
            hint={
              tab === 'deposit' && dep.units
                ? `You get about ${(sharesOut / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })} shares at ${fmtPrice(v.price)}.`
                : canSign
                  ? tab === 'deposit'
                    ? `Wallet: ${fmtUsd(usdc ?? 0)} test USDC`
                    : 'Paid from idle funds at the current share price.'
                  : undefined
            }
          />
          <button className="btn btn-block" disabled={canSign && (busy || !check.units)} onClick={submit}>
            {!canSign ? 'Connect wallet to ' + tab : busy ? 'Confirming…' : tab === 'deposit' ? 'Deposit USDC' : 'Withdraw USDC'}
          </button>
          {canSign && tab === 'deposit' && (usdc ?? 0) < 1_000_000 && (
            <div className="spread">
              <span className="hint">Need test USDC?</span>
              <FaucetButton />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
