import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * Bagian admin yang berulang: judul halaman, panel, toolbar filter, tombol
 * aksi baris, dan grup field di dalam form. Semua memakai token warna publik
 * (ink/line/paper) supaya panel terasa satu keluarga dengan situsnya.
 */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-serif text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[68ch] text-[13px] leading-relaxed text-stone-600">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  )
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn('overflow-hidden rounded-2xl border border-line bg-white', className)}
    >
      {children}
    </section>
  )
}

export function Toolbar({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border border-line bg-white p-2 sm:flex-row sm:items-center',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function RowAction({
  label,
  onClick,
  tone = 'default',
  children,
}: {
  label: string
  onClick: () => void
  tone?: 'default' | 'danger'
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none',
        tone === 'danger'
          ? 'hover:bg-red-50 hover:text-red-600'
          : 'hover:bg-emerald-50 hover:text-emerald-800',
      )}
    >
      {children}
    </button>
  )
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <fieldset className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-[12px] font-semibold text-stone-700">{title}</span>
        {description ? <span className="text-[11px] text-stone-500">{description}</span> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  )
}

/**
 * Sakelar on/off. Memakai role="switch" supaya pembaca layar mengumumkan
 * statusnya, bukan sekadar tombol biasa.
 */
export function Switch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: {
  id: string
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-5', className)}>
      <div className="min-w-0">
        <label
          id={`${id}-label`}
          htmlFor={id}
          className="block cursor-pointer text-[13px] font-semibold text-stone-800"
        >
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 max-w-[62ch] text-[12px] leading-relaxed text-stone-500">
            {description}
          </p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60',
          checked ? 'border-emerald-700 bg-emerald-700' : 'border-stone-300 bg-stone-200',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-0.5 left-0.5 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  )
}
