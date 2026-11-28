import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { explorerTx } from './program'
import { explainError } from './actions'

type Tone = 'pending' | 'ok' | 'error'
interface Toast {
  id: number
  tone: Tone
  title: string
  detail?: string
  sig?: string
}

interface ToastApi {
  /** Runs a transaction with pending / success / failure feedback. Returns the signature or null. */
  run: (label: string, fn: () => Promise<string>, success?: string) => Promise<string | null>
}

const Ctx = createContext<ToastApi | null>(null)
let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const upsert = (t: Toast) => setToasts((all) => [...all.filter((x) => x.id !== t.id), t].slice(-4))
  const dismiss = (id: number) => setToasts((all) => all.filter((t) => t.id !== id))

  const run = useCallback<ToastApi['run']>(async (label, fn, success) => {
    const id = nextId++
    upsert({ id, tone: 'pending', title: label, detail: 'Approve in your wallet, then wait for devnet to confirm.' })
    try {
      const sig = await fn()
      upsert({ id, tone: 'ok', title: success ?? `${label}: done`, sig })
      window.setTimeout(() => dismiss(id), 9000)
      return sig
    } catch (e) {
      upsert({ id, tone: 'error', title: `${label} failed`, detail: explainError(e) })
      console.error(e)
      return null
    }
  }, [])

  return (
    <Ctx.Provider value={{ run }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <div className="toast-body">
              <strong>{t.title}</strong>
              {t.detail && <span>{t.detail}</span>}
              {t.sig && (
                <a href={explorerTx(t.sig)} target="_blank" rel="noreferrer">
                  View on Solana Explorer
                </a>
              )}
            </div>
            {t.tone !== 'pending' && (
              <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast outside ToastProvider')
  return c
}
