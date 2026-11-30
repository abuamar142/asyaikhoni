import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from '@tanstack/react-router'
import { BookOpen, Bookmark, GraduationCap, LayoutDashboard, LogOut, Tags } from 'lucide-react'

import { Button } from '@/components/ui'
import { authClient } from '@/lib/auth-client'
import { getSession } from '@/server/auth-fns'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    const session = await getSession()
    if (!session?.isAdmin) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
    return { session }
  },
  head: () => ({
    meta: [
      { title: 'Admin — PPTQ Asy-Syaikhoni' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: AdminLayout,
})

const NAV = [
  { to: '/admin/santri', label: 'Santri', icon: GraduationCap },
  { to: '/admin/amalan', label: 'Amalan', icon: BookOpen },
  { to: '/admin/kategori', label: 'Kategori', icon: Tags },
] as const

function AdminLayout() {
  const context = Route.useRouteContext()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  async function handleLogout() {
    await authClient.signOut()
    await navigate({ to: '/login', search: { redirect: undefined } })
  }

  return (
    <div className="min-h-dvh bg-stone-100">
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2" aria-label="Buka situs">
              <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7" />
              <span className="hidden text-sm font-semibold text-stone-800 sm:block">
                Asy-Syaikhoni · Admin
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-stone-500 sm:block">
              {context.session.user.email}
            </span>
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Situs
            </Link>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Navigasi admin" className="flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.to)
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-stone-600 hover:bg-white hover:text-emerald-800',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}
          <Link
            to="/amalan/koleksi"
            className="hidden items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-stone-500 hover:bg-white hover:text-emerald-800 lg:inline-flex"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Koleksi offline
          </Link>
        </nav>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}