import { createFileRoute, Link } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, BookmarkCheck, BookmarkPlus, Minus, Printer, Plus, Trash2, Type } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { FolderPicker } from '@/components/practice/folder-picker'
import { LyricRowView } from '@/components/practice/lyric-row'
import { useToast } from '@/components/providers'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Badge, Button, ConfirmDialog, EmptyState } from '@/components/ui'
import type { LyricRow, PracticeDetail } from '@/lib/types'
import { db, getSavedBySlug, removeSavedBySlug, savePractice } from '@/lib/offline/db'
import { useReaderSettings } from '@/lib/use-reader-settings'
import { getPracticeBySlug } from '@/server/practice'

export const Route = createFileRoute('/amalan/$slug')({
  loader: async ({ params }) => {
    try {
      const practice = await getPracticeBySlug({ data: { slug: params.slug } })
      return { practice, offlineError: false as boolean }
    } catch {
      // Offline atau server tidak terjangkau: halaman tetap dirender dari
      // koleksi IndexedDB kalau amalan ini pernah disimpan.
      return { practice: null, offlineError: true as boolean }
    }
  },
  head: ({ loaderData }) => {
    const title = loaderData?.practice?.title
    return {
      meta: [
        { title: title ? `${title} · PPTQ Asy-Syaikhoni` : 'Amalan · PPTQ Asy-Syaikhoni' },
        {
          name: 'description',
          content: loaderData?.practice?.summary || 'Amalan dan lirik dari PPTQ Asy-Syaikhoni.',
        },
      ],
    }
  },
  component: PracticeDetailPage,
})

function PracticeDetailPage() {
  const { practice, offlineError } = Route.useLoaderData()
  const { slug } = Route.useParams()
  const { push } = useToast()
  const settings = useReaderSettings()
  const [local, setLocal] = useState<{
    id: string
    title: string
    summary: string | null
    lyrics: LyricRow[]
  } | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [removing, setRemoving] = useState(false)

  const savedRows = useLiveQuery(
    () => db.saved_amalan.where('slug').equals(slug).toArray(),
    [slug],
    [],
  )
  const savedCount = savedRows?.length ?? 0

  useEffect(() => {
    if (practice) return
    let cancelled = false
    void getSavedBySlug(slug).then((row) => {
      if (!cancelled && row) {
        setLocal({ id: row.amalan_id, title: row.judul, summary: row.ringkasan, lyrics: row.lyrics })
      }
    })
    return () => {
      cancelled = true
    }
  }, [practice, slug])

  const view = useMemo(() => {
    if (practice as PracticeDetail | null) return practice as PracticeDetail
    if (!local) return null
    return {
      id: local.id,
      title: local.title,
      slug,
      summary: local.summary ?? '',
      category: '',
      categoryIds: [],
      iconUrl: '',
      sortOrder: 0,
      active: true,
      contentVersion: 1,
      lyrics: local.lyrics,
      updatedAt: new Date().toISOString(),
      categories: [],
    } satisfies PracticeDetail
  }, [practice, local, slug])

  async function handleSave(folderId: number) {
    if (!view) return
    try {
      await savePractice(view, view.lyrics, folderId)
      push('Amalan disimpan ke koleksi', 'success')
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menyimpan', 'error')
    }
  }

  async function handleRemove() {
    setRemoving(true)
    try {
      await removeSavedBySlug(slug)
      push('Amalan dihapus dari koleksi', 'info')
      setConfirmOpen(false)
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menghapus', 'error')
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[960px] px-5 py-8 sm:px-6 sm:py-12">
        <Link
          to="/amalan"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-emerald-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Semua amalan
        </Link>

        {!view ? (
          <div className="mt-8">
            <EmptyState
              title={offlineError ? 'Amalan ini belum tersimpan offline' : 'Amalan tidak ditemukan'}
              description={
                offlineError
                  ? 'Sambungkan internet, atau buka amalan yang sudah ada di Koleksi Saya.'
                  : 'Mungkin sudah dinonaktifkan atau tautannya salah.'
              }
              action={
                <Link
                  to="/amalan/koleksi"
                  className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white"
                >
                  Buka koleksi
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <header className="mt-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {view.categories.length > 0
                  ? view.categories.map((category) => (
                      <Badge key={category.id} tone="success">
                        {category.name}
                      </Badge>
                    ))
                  : view.category
                    ? <Badge tone="success">{view.category}</Badge>
                    : null}
                {savedCount > 0 ? <Badge tone="warning">Tersimpan · {savedCount} folder</Badge> : null}
              </div>
              <h1 className="mt-3 font-serif text-4xl leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
                {view.title}
              </h1>
              {view.summary ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">{view.summary}</p>
              ) : null}
            </header>

            <div className="no-print mt-6 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-2 shadow-sm">
              <Button
                variant={savedCount > 0 ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => setPickerOpen(true)}
              >
                {savedCount > 0 ? (
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                )}
                {savedCount > 0 ? 'Simpan ke folder lain' : 'Simpan ke koleksi'}
              </Button>
              {savedCount > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Hapus
                </Button>
              ) : null}

              <span className="mx-1 hidden h-5 w-px bg-line sm:block" />

              <Button variant="secondary" size="sm" onClick={settings.toggleLatin} aria-pressed={settings.showLatin}>
                <Type className="h-4 w-4" aria-hidden="true" />
                Latin {settings.showLatin ? 'aktif' : 'mati'}
              </Button>
              <div className="inline-flex items-center rounded-lg border border-line bg-white">
                <button
                  type="button"
                  onClick={settings.decrease}
                  aria-label="Perkecil teks"
                  className="inline-flex h-8 w-8 items-center justify-center text-stone-600 hover:text-emerald-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-10 text-center text-xs font-semibold text-stone-600">
                  {settings.fontSize}
                </span>
                <button
                  type="button"
                  onClick={settings.increase}
                  aria-label="Perbesar teks"
                  className="inline-flex h-8 w-8 items-center justify-center text-stone-600 hover:text-emerald-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak
              </Button>
            </div>

            {offlineError ? (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Ditampilkan dari koleksi offline. Perubahan terbaru dari server belum tersedia.
              </p>
            ) : null}

            <article className="mt-6 rounded-2xl border border-line bg-[#fffdf7] p-4 shadow-sm sm:p-6">
              <div className="rounded-xl border border-dashed border-emerald-900/10 px-3 py-2 sm:px-5">
                {view.lyrics.length === 0 ? (
                  <p className="py-10 text-center text-sm text-stone-500">
                    Lirik untuk amalan ini belum diisi.
                  </p>
                ) : (
                  view.lyrics.map((row, index) => (
                    <LyricRowView
                      key={row.id ?? `${row.arab}-${index}`}
                      row={row}
                      showLatin={settings.showLatin}
                      fontSize={settings.fontSize}
                    />
                  ))
                )}
              </div>
            </article>
          </>
        )}
      </main>
      <SiteFooter />

      <FolderPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={handleSave} />
      <ConfirmDialog
        open={confirmOpen}
        title="Hapus dari koleksi?"
        description="Amalan ini dihapus dari semua folder di perangkat ini."
        busy={removing}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleRemove}
      />
    </div>
  )
}
