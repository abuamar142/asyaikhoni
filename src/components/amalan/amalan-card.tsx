import { Link } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/providers'
import { Badge } from '@/components/ui'
import type { Amalan } from '@/lib/types'
import { db, removeSavedBySlug, saveAmalan } from '@/lib/offline/db'

export function AmalanCard({ amalan }: { amalan: Amalan }) {
  const { push } = useToast()
  const [busy, setBusy] = useState(false)
  const savedCount = useLiveQuery(
    () => db.saved_amalan.where('amalan_id').equals(amalan.id).count(),
    [amalan.id],
    0,
  )

  async function toggleSaved() {
    setBusy(true)
    try {
      if ((savedCount ?? 0) > 0) {
        await removeSavedBySlug(amalan.slug)
        push('Dihapus dari koleksi', 'info')
      } else {
        await saveAmalan(amalan, amalan.lyrics, 0)
        push('Disimpan ke koleksi utama', 'success')
      }
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal mengubah koleksi', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-emerald-200">
      <div className="flex items-start justify-between gap-3">
        <Link
          to="/amalan/$slug"
          params={{ slug: amalan.slug }}
          className="min-w-0 flex-1 focus-visible:outline-none"
        >
          <h3 className="font-serif text-lg leading-snug font-semibold text-stone-900 group-hover:text-emerald-800">
            {amalan.judul}
          </h3>
        </Link>
        <button
          type="button"
          onClick={toggleSaved}
          disabled={busy}
          aria-label={(savedCount ?? 0) > 0 ? 'Hapus dari koleksi' : 'Simpan ke koleksi'}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-emerald-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
        >
          {(savedCount ?? 0) > 0 ? (
            <BookmarkCheck className="h-4 w-4" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>
      </div>

      {amalan.ringkasan ? (
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-stone-500">{amalan.ringkasan}</p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
        {amalan.kategori ? <Badge tone="success">{amalan.kategori}</Badge> : null}
        <span className="text-[11px] text-stone-400">{amalan.lyrics.length} baris</span>
      </div>
    </article>
  )
}