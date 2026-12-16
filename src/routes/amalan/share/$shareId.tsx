import { createFileRoute, Link } from '@tanstack/react-router'
import { Download, Share2 } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/providers'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Button, EmptyState } from '@/components/ui'
import { LyricRowView } from '@/components/practice/lyric-row'
import { savePracticeBatch } from '@/lib/offline/db'
import { fetchShareBundle } from '@/lib/offline/share'
import { useReaderSettings } from '@/lib/use-reader-settings'

export const Route = createFileRoute('/amalan/share/$shareId')({
  loader: async ({ params }) => {
    const bundle = await fetchShareBundle(params.shareId)
    return { bundle }
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.bundle ? `${loaderData.bundle.title} · PPTQ Asy-Syaikhoni` : 'Koleksi dibagikan' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: SharePage,
})

function SharePage() {
  const { bundle } = Route.useLoaderData()
  const { push } = useToast()
  const settings = useReaderSettings()
  const [busy, setBusy] = useState(false)

  async function saveAll() {
    if (!bundle) return
    setBusy(true)
    try {
      await savePracticeBatch(
        bundle.items.map((item) => ({
          source: {
            id: item.practice_id,
            title: item.title,
            slug: item.slug,
            summary: null,
            contentVersion: item.version_at_share,
          },
          lyrics: item.lyrics,
          folderId: 0,
        })),
      )
      push(`${bundle.items.length} amalan disimpan ke koleksi utama`, 'success')
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menyimpan koleksi', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-5 py-10 sm:px-6">
        {!bundle ? (
          <EmptyState
            title="Koleksi tidak ditemukan"
            description="Link mungkin salah, atau koleksi ini dibuat offline di perangkat lain."
            action={
              <Link
                to="/amalan"
                className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white"
              >
                Buka katalog amalan
              </Link>
            }
          />
        ) : (
          <>
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-emerald-800 uppercase">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Koleksi dibagikan
            </p>
            <h1 className="mt-4 font-serif text-4xl font-semibold tracking-[-0.03em] text-ink">
              {bundle.title}
            </h1>
            {bundle.description ? (
              <p className="mt-2 text-sm text-stone-600">{bundle.description}</p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button onClick={saveAll} disabled={busy}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {busy ? 'Menyimpan…' : `Simpan semua (${bundle.items.length})`}
              </Button>
              <Button variant="secondary" onClick={settings.toggleLatin} aria-pressed={settings.showLatin}>
                Latin {settings.showLatin ? 'aktif' : 'mati'}
              </Button>
              <span className="text-xs text-stone-500">{bundle.items.length} amalan</span>
            </div>

            <div className="mt-8 space-y-5">
              {bundle.items.map((item) => (
                <article key={item.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-xl font-semibold text-stone-900">{item.title}</h2>
                    <Link
                      to="/amalan/$slug"
                      params={{ slug: item.slug }}
                      className="text-xs font-semibold text-emerald-800 hover:underline"
                    >
                      Buka amalan
                    </Link>
                  </div>
                  <div className="mt-3 rounded-xl border border-dashed border-emerald-900/10 bg-[#fffdf7] px-3 py-2">
                    {item.lyrics.map((row, index) => (
                      <LyricRowView
                        key={row.id ?? `${item.id}-${index}`}
                        row={row}
                        showLatin={settings.showLatin}
                        fontSize={settings.fontSize}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}