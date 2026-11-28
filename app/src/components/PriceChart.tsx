import type { PricePoint } from '../lib/data'
import { fmtDate, fmtPrice } from '../lib/format'

const W = 720
const H = 200
const PAD = { l: 52, r: 16, t: 14, b: 26 }

const TICK: Record<PricePoint['kind'], string | null> = {
  start: null,
  repaid: 'var(--up)',
  late: 'var(--due)',
  liquidated: 'var(--down)',
}
const LABEL: Record<PricePoint['kind'], string> = {
  start: 'Start',
  repaid: 'Repaid on time',
  late: 'Repaid late',
  liquidated: 'Liquidated',
}

/**
 * Share price as a step line, one step per closed draw. Cycles are spaced evenly rather than by
 * clock time, because the price only ever moves when a draw closes.
 */
export function PriceChart({ points }: { points: PricePoint[] }) {
  const last = points[points.length - 1]?.price ?? 1
  const n = points.length // steps; the line runs on to "now" after the last one
  const prices = points.map((p) => p.price)
  let lo = Math.min(...prices, 1)
  let hi = Math.max(...prices, 1)
  const span = Math.max(hi - lo, 0.01)
  lo -= span * 0.25
  hi += span * 0.25

  const x = (i: number) => PAD.l + (i / n) * (W - PAD.l - PAD.r)
  const y = (p: number) => PAD.t + (1 - (p - lo) / (hi - lo)) * (H - PAD.t - PAD.b)

  let d = `M ${x(0)} ${y(points[0]?.price ?? 1)}`
  for (let i = 1; i < n; i++) d += ` H ${x(i)} V ${y(points[i].price)}`
  d += ` H ${x(n)}`
  const area = `${d} V ${H - PAD.b} H ${x(0)} Z`
  const ticks = [lo + (hi - lo) * 0.2, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.8]

  return (
    <figure style={{ margin: 0 }}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Share price history, now ${fmtPrice(last)}`}>
        <g className="grid">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
              <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end">
                {fmtPrice(t)}
              </text>
            </g>
          ))}
          <line x1={PAD.l} x2={W - PAD.r} y1={y(1)} y2={y(1)} strokeDasharray="3 4" />
        </g>
        <path className="area" d={area} />
        <path className="line" d={d} />
        {points.map((m, i) =>
          TICK[m.kind] ? (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(m.price) - 10} y2={H - PAD.b} stroke={TICK[m.kind]!} strokeWidth="1.5" />
              <circle cx={x(i)} cy={y(m.price)} r="4.5" fill={TICK[m.kind]!} stroke="var(--paper-lift)" strokeWidth="2">
                <title>
                  {`Cycle ${i} · ${LABEL[m.kind]} · ${fmtPrice(m.price)} · ${fmtDate(m.time)}`}
                </title>
              </circle>
              <text x={x(i)} y={H - 8} textAnchor="middle" className="axis-label" fill="var(--ink-3)" fontSize="11">
                {i}
              </text>
            </g>
          ) : null,
        )}
        <g className="axis">
          <text x={PAD.l} y={H - 8}>
            {points[0] ? fmtDate(points[0].time) : ''}
          </text>
          <text x={W - PAD.r} y={H - 8} textAnchor="end">
            Now {fmtPrice(last)}
          </text>
        </g>
      </svg>
      <figcaption className="chart-legend">
        <span>
          <i style={{ background: 'var(--up)' }} /> Repaid on time
        </span>
        <span>
          <i style={{ background: 'var(--due)' }} /> Repaid late
        </span>
        <span>
          <i style={{ background: 'var(--down)' }} /> Liquidated
        </span>
        <span className="muted">Numbers are draw cycles. Dashed line = 1.0000, the starting price.</span>
      </figcaption>
    </figure>
  )
}
