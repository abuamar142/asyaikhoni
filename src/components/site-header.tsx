import { Link, useRouterState } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { navigationMenu, pondok } from '@/data/pondok'
import { cn } from '@/lib/utils'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header className="no-print sticky top-0 z-50 border-b border-emerald-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3" aria-label={pondok.shortName}>
          <img src="/logo.svg" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="hidden sm:block">
            <span className="block text-base leading-tight font-semibold text-emerald-800">
              {pondok.shortName.split(' ')[0]}
            </span>
            <span className="block text-[11px] leading-tight text-emerald-700">
              {pondok.shortName.split(' ').slice(1).join(' ')}
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {navigationMenu.map((item) =>
            item.hash ? (
              <Link
                key={item.name}
                to={item.href}
                hash={item.hash}
                className="text-sm font-medium text-stone-600 transition-colors hover:text-emerald-700"
              >
                {item.name}
              </Link>
            ) : (
              <Link
                key={item.name}
                to={item.href}
                className="text-sm font-medium text-stone-600 transition-colors hover:text-emerald-700"
              >
                {item.name}
              </Link>
            ),
          )}
        </div>

        <a
          href={pondok.social.whatsapp}
          target="_blank"
          rel="noreferrer"
          className="hidden h-10 items-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 lg:inline-flex"
        >
          Daftar Sekarang
        </a>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <div
        id="mobile-menu"
        className={cn('border-t border-emerald-100 bg-white lg:hidden', open ? 'block' : 'hidden')}
      >
        <div className="space-y-1 px-4 py-4">
          {navigationMenu.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              hash={item.hash}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {item.name}
            </Link>
          ))}
          <a
            href={pondok.social.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex h-10 items-center justify-center rounded-lg bg-emerald-700 text-sm font-semibold text-white"
          >
            Daftar Sekarang
          </a>
        </div>
      </div>
    </header>
  )
}