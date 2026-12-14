import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Providers } from '@/components/providers'
import { PwaRegister } from '@/components/pwa-register'
import appCss from '@/styles.css?url'

const SITE_NAME = "PPTQ Asy-Syaikhoni"
const DESCRIPTION =
  "Pondok Pesantren Tahfidzul Qur'an Asy-Syaikhoni, pusat pendidikan Islam dengan program tahfidz Al-Qur'an di Nganjuk, Jawa Timur."

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#15803d' },
      { title: SITE_NAME },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:type', content: 'website' },
      { property: 'og:title', content: SITE_NAME },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:image', content: 'https://asyaikhoni.abuamar.online/og-image.png' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      {
        rel: 'preload',
        href: '/fonts/rP2Hp2ywxg089UriCZOIHQ.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: '/fonts/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeA.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      { rel: 'stylesheet', href: '/fonts/fonts.css' },
      { rel: 'stylesheet', href: appCss },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'icon', href: '/logo-icon.png', type: 'image/png', sizes: '64x64' },
      { rel: 'apple-touch-icon', href: '/icons/icon-192.png' },
      { rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/' },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  errorComponent: RootError,
  notFoundComponent: RootNotFound,
})

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootComponent() {
  return (
    <Providers>
      <Outlet />
      <PwaRegister />
    </Providers>
  )
}

function RootError({ error }: ErrorComponentProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold tracking-[0.18em] text-emerald-800 uppercase">Gangguan</p>
        <h1 className="mt-2 font-serif text-2xl text-ink">Halaman gagal dimuat</h1>
        <p className="mt-2 text-sm text-stone-600">
          Coba muat ulang. Kalau sedang offline, buka amalan yang sudah disimpan di koleksi.
        </p>
        <pre className="mt-3 overflow-auto rounded-lg bg-stone-50 p-3 text-[11px] text-stone-500">
          {(error instanceof Error ? error.message : String(error)).slice(0, 200)}
        </pre>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Muat ulang
          </button>
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Beranda
          </Link>
        </div>
      </div>
    </main>
  )
}

function RootNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4">
      <div className="text-center">
        <p className="font-serif text-5xl text-emerald-800">404</p>
        <p className="mt-2 text-sm text-stone-600">Halaman ini tidak ada.</p>
        <Link
          to="/"
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  )
}