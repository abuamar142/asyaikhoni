import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'

type ToastKind = 'success' | 'error' | 'info'
type ToastAction = { label: string; onClick: () => void }
type ToastItem = { id: number; message: string; kind: ToastKind; action?: ToastAction }

type ToastApi = {
  push: (message: string, kind?: ToastKind, action?: ToastAction) => void
  clear: () => void
}

const MAX_TOASTS = 4
const TOAST_DURATION_MS: Record<ToastKind, number> = {
  success: 4200,
  info: 4200,
  error: 6500,
}
const TOAST_ACTION_MS = 8000

const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast harus dipakai di dalam <Providers>')
  return ctx
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    (message: string, kind: ToastKind = 'info', action?: ToastAction) => {
      const text = message.trim()
      if (!text) return
      const id = nextId.current++
      setItems((prev) => {
        // Pesan yang sama tidak ditumpuk; toast lama tetap menjadi acuan.
        if (prev.some((item) => item.message === text && item.kind === kind)) return prev
        return [...prev, { id, message: text, kind, action }].slice(-MAX_TOASTS)
      })
      window.setTimeout(
        () => {
          setItems((prev) => prev.filter((item) => item.id !== id))
        },
        action ? TOAST_ACTION_MS : TOAST_DURATION_MS[kind],
      )
    },
    [],
  )

  const clear = useCallback(() => setItems([]), [])

  const api = useMemo(() => ({ push, clear }), [push, clear])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 right-4 z-[90] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto w-full max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg',
              item.kind === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-900',
              item.kind === 'error' && 'border-red-200 bg-red-50 text-red-900',
              item.kind === 'info' && 'border-stone-200 bg-white text-stone-800',
            )}
          >
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="-mt-0.5 -mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-md opacity-60 transition-opacity hover:bg-black/5 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-stone-400/40 focus-visible:outline-none"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {item.action ? (
              <button
                type="button"
                onClick={item.action.onClick}
                className="mt-2 inline-flex h-7 items-center rounded-md border border-current/20 px-2.5 text-[12px] font-semibold transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-stone-400/40 focus-visible:outline-none"
              >
                {item.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function Providers({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>
}