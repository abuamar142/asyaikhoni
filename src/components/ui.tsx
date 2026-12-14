import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  X,
} from 'lucide-react'

import { cn } from '@/lib/utils'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'warning'
type ButtonSize = 'sm' | 'md' | 'lg'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-emerald-700 bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 focus-visible:ring-emerald-700',
  secondary:
    'border-line bg-white text-stone-700 shadow-sm hover:border-emerald-200 hover:bg-emerald-50 focus-visible:ring-emerald-600/30',
  ghost:
    'border-transparent bg-transparent text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-stone-300',
  danger:
    'border-red-500 bg-red-500 text-white shadow-sm hover:bg-red-600 focus-visible:ring-red-500',
  warning:
    'border-amber-300 bg-amber-300 text-emerald-950 shadow-sm hover:bg-amber-200 focus-visible:ring-amber-400',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-6 text-sm',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  pill?: boolean
  block?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', pill, block, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 border font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        pill ? 'rounded-full' : 'rounded-lg',
        BUTTON_SIZES[size],
        BUTTON_VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...props}
    />
  )
})

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border bg-white px-3 text-sm text-stone-900 shadow-sm transition-colors placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none disabled:bg-stone-50',
        invalid ? 'border-red-400' : 'border-stone-300',
        className,
      )}
      {...props}
    />
  )
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          'w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm transition-colors placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none',
          className,
        )}
        {...props}
      />
    )
  },
)

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
}

/**
 * Dropdown sendiri, bukan <select> native: daftar opsi dirender sebagai listbox
 * yang mengambang di atas semua panel (lewat portal), jadi tidak terpotong
 * overflow modal. Teks trigger punya ruang kanan untuk chevron dan tetap
 * keyboard-accessible (Arrow/Home/End/Enter/Escape).
 */
export function Select({
  value,
  options,
  onChange,
  id,
  className,
  placeholder = 'Pilih…',
  disabled,
  invalid,
  'aria-label': ariaLabel,
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  id?: string
  className?: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  'aria-label'?: string
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 })

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const menuHeight = Math.min(options.length * 36 + 10, 280)
    const openUp = window.innerHeight - rect.bottom < menuHeight + 12 && rect.top > menuHeight + 12
    setPos({
      left: rect.left,
      width: rect.width,
      top: openUp ? rect.top - menuHeight - 6 : rect.bottom + 6,
    })
  }, [options.length])

  const openMenu = useCallback(() => {
    if (disabled) return
    place()
    setActive(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }, [disabled, place, selectedIndex])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    const onResize = () => setOpen(false)
    /**
     * Gulir halaman menutup dropdown, tetapi gulir di dalam daftar opsi tidak.
     * Daftar berisi 114 surah dan harus bisa digulir; hover atau tombol panah
     * memanggil scrollIntoView pada opsi aktif, dan event scroll itu tidak
     * boleh dianggap sebagai halaman yang bergeser.
     */
    const onScroll = (event: Event) => {
      const target = event.target
      if (target instanceof Node && listRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function move(step: number) {
    if (options.length === 0) return
    let next = active
    for (let i = 0; i < options.length; i += 1) {
      next = (next + step + options.length) % options.length
      if (!options[next]?.disabled) break
    }
    setActive(next)
  }

  function choose(index: number) {
    const option = options[index]
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        openMenu()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(active)
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          'relative flex h-10 w-full items-center rounded-lg border bg-white pr-9 pl-3 text-left text-sm shadow-sm transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none disabled:bg-stone-50 disabled:opacity-60',
          invalid ? 'border-red-400' : 'border-stone-300',
          open && 'border-emerald-500 ring-2 ring-emerald-500/15',
          className,
        )}
      >
        <span className={cn('min-w-0 truncate', selected ? 'text-stone-900' : 'text-stone-400')}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute right-3 h-4 w-4 text-stone-400 transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              style={{ top: pos.top, left: pos.left, width: pos.width }}
              className="admin-pop fixed z-[100] max-h-[280px] overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-[0_24px_60px_-24px_rgba(18,41,26,0.35)]"
            >
              {options.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-stone-500">Tidak ada pilihan</p>
              ) : null}
              {options.map((option, index) => {
                const isSelected = option.value === value
                return (
                  <button
                    key={option.value}
                    id={`${listId}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-index={index}
                    disabled={option.disabled}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(index)}
                    className={cn(
                      'flex h-9 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm transition-colors',
                      index === active ? 'bg-stone-100' : 'bg-transparent',
                      isSelected ? 'font-medium text-emerald-900' : 'text-stone-700',
                      option.disabled && 'cursor-not-allowed opacity-40',
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                    ) : null}
                  </button>
                )
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  error?: string | null
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold tracking-wide text-stone-700">
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11px] leading-relaxed text-stone-500">{hint}</p> : null}
      {error ? <p className="text-[11px] font-medium text-red-600">{error}</p> : null}
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'brand'
  className?: string
}) {
  const tones = {
    neutral: 'border-stone-200 bg-stone-50 text-stone-600',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-red-200 bg-red-50 text-red-700',
    brand: 'border-emerald-700 bg-emerald-700 text-white',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-white p-5 shadow-sm', className)}>
      {children}
    </div>
  )
}

export function Spinner({ label = 'Memuat…' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-stone-500">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-700"
      />
      {label}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-14 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl border border-line bg-white text-stone-400">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <p className="text-sm font-semibold text-stone-800">{title}</p>
      {description ? (
        <p className="mt-1 max-w-[38ch] text-xs leading-relaxed text-stone-500">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label = 'Cari',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}) {
  const id = useId()
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-stone-300 bg-white pr-9 pl-9 text-sm shadow-sm placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Bersihkan pencarian"
          className="absolute top-1/2 right-2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const
const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const

function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * Pemilih tanggal sendiri: trigger bergaya input, kalender mengambang lewat
 * portal. Nilai tetap ISO `YYYY-MM-DD` seperti input date native, jadi server
 * dan formatDate tidak berubah. Keyboard: panah pindah hari, PageUp/Down pindah
 * bulan, Enter memilih, Escape menutup.
 */
export function DatePicker({
  value,
  onChange,
  id,
  className,
  placeholder = 'Pilih tanggal',
  invalid,
  defaultMonth,
}: {
  value: string
  onChange: (value: string) => void
  id?: string
  className?: string
  placeholder?: string
  invalid?: boolean
  defaultMonth?: string
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const selected = parseIsoDate(value)
  const [view, setView] = useState(
    () => parseIsoDate(defaultMonth ?? '') ?? selected ?? new Date(),
  )
  const [cursor, setCursor] = useState<Date>(() => selected ?? new Date())

  function place() {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = 292
    const height = 356
    const openUp = window.innerHeight - rect.bottom < height + 12 && rect.top > height + 12
    setPos({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      top: openUp ? rect.top - height - 6 : rect.bottom + 6,
    })
  }

  function openCalendar() {
    const base = selected ?? parseIsoDate(defaultMonth ?? '') ?? new Date()
    setView(new Date(base.getFullYear(), base.getMonth(), 1))
    setCursor(base)
    place()
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    panelRef.current?.focus()
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onReflow = () => setOpen(false)
    /**
     * Gulir halaman saat kalender terbuka tidak menutupnya: posisi kalender
     * dihitung ulang mengikuti trigger. Hanya ditutup bila trigger keluar
     * layar. Tanpa ini, gulir halus sesaat setelah trigger diklik (misalnya
     * dari scrollTo) langsung menutup kalender yang baru dibuka.
     */
    const onScroll = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setOpen(false)
        return
      }
      place()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('resize', onReflow)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('resize', onReflow)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  function shiftMonth(step: number) {
    const next = new Date(view.getFullYear(), view.getMonth() + step, 1)
    setView(next)
    setCursor(new Date(next.getFullYear(), next.getMonth(), 1))
  }

  function moveCursor(days: number) {
    const next = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + days)
    setCursor(next)
    if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) {
      setView(new Date(next.getFullYear(), next.getMonth(), 1))
    }
  }

  function pick(date: Date) {
    onChange(isoDate(date))
    setOpen(false)
    triggerRef.current?.focus()
  }

  function onPanelKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.target !== panelRef.current) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveCursor(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveCursor(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveCursor(-7)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveCursor(7)
    } else if (event.key === 'PageUp') {
      event.preventDefault()
      shiftMonth(-1)
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      shiftMonth(1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      pick(cursor)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  const firstOfMonth = new Date(view.getFullYear(), view.getMonth(), 1)
  const leading = (firstOfMonth.getDay() + 6) % 7
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const today = isoDate(new Date())

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={cn(
          'relative flex h-10 w-full items-center rounded-lg border bg-white pr-9 pl-3 text-left text-sm shadow-sm transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none',
          invalid ? 'border-red-400' : 'border-stone-300',
          open && 'border-emerald-500 ring-2 ring-emerald-500/15',
          className,
        )}
      >
        <span className={cn('truncate', selected ? 'text-stone-900' : 'text-stone-400')}>
          {selected
            ? `${String(selected.getDate()).padStart(2, '0')}/${String(selected.getMonth() + 1).padStart(2, '0')}/${selected.getFullYear()}`
            : placeholder}
        </span>
        <CalendarDays
          aria-hidden="true"
          className="pointer-events-none absolute right-3 h-4 w-4 text-stone-400"
        />
      </button>

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Pilih tanggal"
              tabIndex={-1}
              onKeyDown={onPanelKeyDown}
              style={{ top: pos.top, left: pos.left }}
              className="admin-pop fixed z-[100] w-[292px] rounded-xl border border-line bg-white p-3 shadow-[0_24px_60px_-24px_rgba(18,41,26,0.35)] outline-none"
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-12)}
                    aria-label="Tahun sebelumnya"
                    className="grid h-7 w-7 place-items-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  >
                    <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Bulan sebelumnya"
                    className="grid h-7 w-7 place-items-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <span className="text-[13px] font-semibold text-stone-800">
                  {MONTH_NAMES[view.getMonth()]} {view.getFullYear()}
                </span>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Bulan berikutnya"
                    className="grid h-7 w-7 place-items-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(12)}
                    aria-label="Tahun berikutnya"
                    className="grid h-7 w-7 place-items-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  >
                    <ChevronsRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-7 gap-0.5">
                {DAY_NAMES.map((day) => (
                  <span
                    key={day}
                    className="grid h-7 place-items-center text-[10px] font-semibold tracking-wide text-stone-400 uppercase"
                  >
                    {day}
                  </span>
                ))}
                {Array.from({ length: leading }, (_, index) => (
                  <span key={`blank-${index}`} aria-hidden="true" />
                ))}
                {Array.from({ length: daysInMonth }, (_, index) => {
                  const day = index + 1
                  const date = new Date(view.getFullYear(), view.getMonth(), day)
                  const iso = isoDate(date)
                  const isSelected = selected ? iso === isoDate(selected) : false
                  const isCursor = iso === isoDate(cursor)
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => pick(date)}
                      aria-label={`${day} ${MONTH_NAMES[view.getMonth()]} ${view.getFullYear()}`}
                      aria-current={iso === today ? 'date' : undefined}
                      className={cn(
                        'grid h-8 place-items-center rounded-md text-[12.5px] tabular-nums transition-colors',
                        isSelected
                          ? 'bg-emerald-700 font-semibold text-white'
                          : isCursor
                            ? 'bg-emerald-50 text-emerald-900'
                            : 'text-stone-700 hover:bg-stone-100',
                        iso === today && !isSelected && 'ring-1 ring-emerald-300',
                      )}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                <button
                  type="button"
                  onClick={() => pick(new Date())}
                  className="rounded-md px-2 py-1 text-[11.5px] font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  Hari ini
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange('')
                    setOpen(false)
                    triggerRef.current?.focus()
                  }}
                  className="rounded-md px-2 py-1 text-[11.5px] font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-700"
                >
                  Kosongkan
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  // Callback disimpan di ref supaya efek di bawah hanya berjalan saat modal
  // dibuka. Kalau `onClose` ikut jadi dependency, pemanggil yang mendefinisikan
  // callback inline akan memicu efek ini tiap render, dan fokus field di dalam
  // modal pindah ke panel setiap kali pengguna mengetik satu karakter.
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-stone-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          'admin-pop max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-white shadow-2xl outline-none sm:rounded-2xl',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white/95 px-5 py-3 backdrop-blur">
          <h2 className="text-[14px] font-semibold text-stone-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-8 w-8 place-items-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-white/95 px-5 py-3 backdrop-blur">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Batal
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Memproses…' : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-stone-600">{description}</p>
    </Modal>
  )
}

export function PageHero({
  eyebrow,
  eyebrowAccent,
  title,
  titleAccent,
  description,
  actions,
  aside,
}: {
  eyebrow: string
  eyebrowAccent?: string
  title: string
  titleAccent: string
  description: string
  actions?: ReactNode
  aside?: ReactNode
}) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-[360px] -right-[360px] hidden h-[520px] w-[520px] rounded-full border border-emerald-900/5 lg:block" />
        <div className="absolute -top-[310px] -right-[310px] hidden h-[420px] w-[420px] rounded-full border border-emerald-100/50 lg:block" />
        <div className="absolute -top-[260px] -right-[260px] hidden h-[320px] w-[320px] rounded-full border border-emerald-100/30 lg:block" />
      </div>
      <div className="relative mx-auto max-w-[1280px] px-5 py-9 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="max-w-[44rem]">
            <div className="mb-4 inline-flex flex-wrap items-center gap-2">
              <span className="hidden h-px w-8 bg-emerald-700 sm:block" />
              <span className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">
                {eyebrow}
              </span>
              {eyebrowAccent ? (
                <span className="hidden items-center gap-2 sm:inline-flex">
                  <span className="h-1 w-1 rounded-full bg-amber-400" />
                  <span className="text-[11px] font-medium tracking-[0.2em] text-stone-500 uppercase">
                    {eyebrowAccent}
                  </span>
                </span>
              ) : null}
            </div>
            <h1 className="font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-[42px] lg:text-[48px]">
              {title} <em className="font-light text-emerald-800 italic">{titleAccent}</em>
            </h1>
            <p className="mt-3.5 max-w-[38rem] text-sm leading-relaxed text-pretty text-stone-600 sm:text-[16px]">
              {description}
            </p>
          </div>
          {aside ? <div className="hidden shrink-0 text-right lg:block">{aside}</div> : null}
        </div>
        {actions ? (
          <div className="mt-7 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function Pagination({
  total,
  limit,
  offset,
  onChange,
}: {
  total: number
  limit: number
  offset: number
  onChange: (offset: number) => void
}) {
  if (total <= limit) return null
  const page = Math.floor(offset / limit) + 1
  const pages = Math.ceil(total / limit)
  return (
    <div className="flex items-center justify-between gap-3 pt-2 text-xs text-stone-500">
      <span>
        {offset + 1}–{Math.min(offset + limit, total)} dari {total}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(Math.max(0, offset - limit))}
        >
          Sebelumnya
        </Button>
        <span className="px-2 font-medium text-stone-600">
          {page} / {pages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= pages}
          onClick={() => onChange(offset + limit)}
        >
          Berikutnya
        </Button>
      </div>
    </div>
  )
}