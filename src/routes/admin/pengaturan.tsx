import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'

import { PageHeader, Panel, Switch } from '@/components/admin/kit'
import { useToast } from '@/components/providers'
import { getAdminSettings, setPublicStudents } from '@/server/settings'

export const Route = createFileRoute('/admin/pengaturan')({
  loader: async () => getAdminSettings(),
  component: SettingsPage,
})

function SettingsPage() {
  const { publicStudents } = Route.useLoaderData()
  const router = useRouter()
  const { push } = useToast()
  const [enabled, setEnabled] = useState(publicStudents)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setEnabled(publicStudents)
  }, [publicStudents])

  async function handleToggle(next: boolean) {
    setBusy(true)
    try {
      await setPublicStudents({ data: { enabled: next } })
      setEnabled(next)
      push(
        next ? 'Daftar santri publik diaktifkan' : 'Daftar santri publik dimatikan',
        'success',
      )
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menyimpan pengaturan', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengaturan"
        description="Preferensi situs yang berlaku untuk pengunjung tanpa login."
      />

      <Panel>
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-[13px] font-semibold text-stone-800">Publikasi</h2>
          <p className="mt-0.5 text-[12px] text-stone-500">
            Atur data mana yang boleh dilihat pengunjung biasa.
          </p>
        </div>
        <div className="space-y-4 px-5 py-5">
          <Switch
            id="public-students"
            checked={enabled}
            disabled={busy}
            onChange={handleToggle}
            label="Daftar santri untuk publik"
            description="Menampilkan halaman /santri berisi nama, program, tahun masuk, dan status santri. NIK, nomor HP, tanggal lahir, dan data orang tua tidak pernah ditampilkan."
          />

          <div className="rounded-xl border border-line bg-stone-50 px-4 py-3.5">
            {enabled ? (
              <>
                <p className="text-[12px] leading-relaxed text-stone-600">
                  Halaman publik aktif. Pengunjung bisa membuka{' '}
                  <code className="rounded bg-white px-1 py-0.5 text-[11px] text-stone-700">
                    /santri
                  </code>{' '}
                  lewat tautan di footer, dan halaman itu tidak diindeks mesin pencari.
                </p>
                <Link
                  to="/santri"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-stone-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
                >
                  Buka halaman publik
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <p className="text-[12px] leading-relaxed text-stone-600">
                Halaman publik mati. Alamat{' '}
                <code className="rounded bg-white px-1 py-0.5 text-[11px] text-stone-700">
                  /santri
                </code>{' '}
                mengembalikan 404 dan tidak ada data santri yang dikirim ke pengunjung.
              </p>
            )}
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-[13px] font-semibold text-stone-800">Privasi data santri</h2>
        </div>
        <div className="flex gap-3 px-5 py-4">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="text-[12px] leading-relaxed text-stone-600">
            Kolom yang tampil hanya nama, program, tahun masuk, dan status. Untuk menyembunyikan
            satu santri dari daftar publik, buka{' '}
            <Link
              to="/admin/santri"
              className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
            >
              Data santri
            </Link>
            , edit santrinya, lalu aktifkan “Sembunyikan dari daftar publik”.
          </p>
        </div>
      </Panel>
    </div>
  )
}
