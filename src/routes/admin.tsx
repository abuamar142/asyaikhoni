import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import {
  BookOpen,
  BookOpenCheck,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Image as ImageIcon,
  LogOut,
  Menu,
  Settings2,
  Tags,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { useToast } from '@/components/providers'
import { authClient } from '@/lib/auth-client'
import { getSession } from '@/server/auth-fns'
import { countPendingRegistrations } from '@/server/registration'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    const session = await getSession()
    if (!session?.isAdmin) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
    return { session }
  },
  loader: async () => {
    const { count } = await countPendingRegistrations()
    return { pendingRegistrations: count }
  },
  head: () => ({
    meta: [
      { title: 'Admin · PPTQ Asy-Syaikhoni' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: AdminLayout,
})

type NavItem = { to: string; label: string; icon: LucideIcon }

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Data',
    items: [
      { to: '/admin/pendaftaran', label: 'Pendaftaran', icon: ClipboardList },
      { to: '/admin/santri', label: 'Santri', icon: GraduationCap },
      { to: '/admin/setoran', label: 'Setoran', icon: BookOpenCheck },
    ],
  },
  {
    label: 'Konten',
    items: [{ to: '/admin/galeri', label: 'Galeri', icon: ImageIcon }],
  },
  {
    label: 'Katalog amalan',
    items: [
      { to: '/admin/amalan', label: 'Amalan', icon: BookOpen },
      { to: '/admin/kategori', label: 'Kategori', icon: Tags },
    ],
  },
  {
    label: 'Sistem',
    items: [{ to: '/admin/pengaturan', label: 'Pengaturan', icon: Settings2 }],
  },
]

function isActive(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`)
}

function NavList({
  pathname,
  pending,
  onNavigate,
}: {
  pathname: string
  pending: number
  onNavigate?: () => void
}) {
  return (
    <nav
      aria-label="Navigasi admin"
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-1"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-[0.16em] text-emerald-100/60 uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.to)
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none',
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-emerald-50/75 hover:bg-white/5 hover:text-white',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-amber-300' : 'text-emerald-100/60 group-hover:text-emerald-50/90',
                      )}
                      aria-hidden="true"
                    />
                    {item.label}
                    {item.to === '/admin/pendaftaran' && pending > 0 ? (
                      <span className="ml-auto rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] leading-none font-bold text-emerald-950">
                        {pending > 99 ? '99+' : pending}
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function SidebarFooter({
  email,
  onLogout,
  onNavigate,
}: {
  email: string
  onLogout: () => void
  onNavigate?: () => void
}) {
  const initial = email.slice(0, 1).toUpperCase()
  return (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-900 text-[12px] font-semibold text-emerald-50">
          {initial}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11.5px] text-emerald-50/85">{email}</span>
          <span className="block text-[10px] font-medium tracking-[0.14em] text-emerald-100/60 uppercase">
            Administrator
          </span>
        </span>
      </div>
      <div className="mt-1.5 space-y-0.5">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex h-8 items-center gap-2 rounded-lg px-2 text-[12px] font-medium text-emerald-100/75 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Buka situs
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[12px] font-medium text-emerald-100/75 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Keluar
        </button>
      </div>
    </div>
  )
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className={cn(
        'flex items-center gap-2.5 focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none',
        compact ? '' : 'px-5 pt-5 pb-4',
      )}
      aria-label="Buka situs Asy-Syaikhoni"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-paper p-[3px]">
        <img src="/logo-mark.png" alt="" width={30} height={30} className="h-full w-full" />
      </span>
      <span className="min-w-0">
        <span className="block font-serif text-[15.5px] leading-tight font-semibold tracking-[-0.01em] text-white">
          Asy-Syaikhoni
        </span>
        <span className="block text-[9.5px] font-semibold tracking-[0.2em] text-emerald-100/65 uppercase">
          Panel admin
        </span>
      </span>
    </Link>
  )
}

function AdminLayout() {
  const context = Route.useRouteContext()
  const { pendingRegistrations } = Route.useLoaderData()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { push, clear } = useToast()
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    setNavOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!navOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [navOpen])

  async function handleLogout() {
    try {
      const result = await authClient.signOut()
      clear()
      if (result.error) {
        push(result.error.message ?? 'Gagal keluar', 'error')
        return
      }
      push('Berhasil keluar', 'success')
      await navigate({ to: '/login', search: { redirect: undefined } })
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal keluar', 'error')
    }
  }

  const email = context.session.user.email

  return (
    <div className="min-h-dvh bg-admin">
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-emerald-800 focus:shadow-lg"
      >
        Lewati ke konten
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-ink lg:flex">
        <Brand />
        <NavList pathname={pathname} pending={pendingRegistrations} />
        <SidebarFooter email={email} onLogout={handleLogout} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-ink px-4 lg:hidden">
        <Brand compact />
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          aria-label="Buka navigasi"
          aria-expanded={navOpen}
          className="grid h-9 w-9 place-items-center rounded-lg text-emerald-50/80 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {navOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={() => setNavOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi admin"
            className="admin-drawer absolute inset-y-0 left-0 flex w-[280px] max-w-[86vw] flex-col bg-ink shadow-2xl"
          >
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                aria-label="Tutup navigasi"
                autoFocus
                className="grid h-8 w-8 place-items-center rounded-lg text-emerald-50/70 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <NavList
              pathname={pathname}
              pending={pendingRegistrations}
              onNavigate={() => setNavOpen(false)}
            />
            <SidebarFooter
              email={email}
              onLogout={handleLogout}
              onNavigate={() => setNavOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <main id="admin-content" tabIndex={-1} className="outline-none lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
