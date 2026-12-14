import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/providers'
import { Button, Field, Input } from '@/components/ui'
import { authClient } from '@/lib/auth-client'
import { getSession } from '@/server/auth-fns'

export const Route = createFileRoute('/login')({
  validateSearch: (raw: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof raw.redirect === 'string' && raw.redirect.startsWith('/') ? raw.redirect : undefined,
  }),
  beforeLoad: async () => {
    const session = await getSession()
    if (session?.isAdmin) throw redirect({ to: '/admin/santri' })
  },
  head: () => ({
    meta: [
      { title: 'Masuk admin · PPTQ Asy-Syaikhoni' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { push, clear } = useToast()
  const { redirect: redirectTo } = Route.useSearch()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await authClient.signIn.email({ email, password })
      if (result.error) {
        setError(result.error.message ?? 'Email atau password salah')
        return
      }
      clear()
      push('Berhasil masuk. Selamat datang.', 'success')
      await navigate({ to: redirectTo ?? '/admin/santri' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <img src="/logo-mark.png" alt="" width={56} height={56} className="mx-auto h-14 w-14" />
          <h1 className="mt-3 font-serif text-2xl font-semibold text-ink">Masuk admin</h1>
          <p className="mt-1 text-xs text-stone-500">
            Panel pengelolaan santri dan konten Asy-Syaikhoni.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <div className="space-y-4">
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoFocus
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>
          </div>

          {error ? (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          <Button type="submit" block className="mt-5" disabled={busy}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {busy ? 'Memeriksa…' : 'Masuk'}
          </Button>
        </form>

        <p className="mt-4 text-center text-[11px] text-stone-400">
          Akun dibuat oleh pengelola. Tidak ada pendaftaran publik.
        </p>
      </div>
    </main>
  )
}