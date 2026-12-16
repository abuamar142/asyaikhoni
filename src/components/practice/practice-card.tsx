import { Link } from '@tanstack/react-router'
import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/providers'
import { Badge } from '@/components/ui'
import type { PracticeSummary } from '@/lib/types'
import { removeSavedBySlug, savePractice } from '@/lib/offline/db'
import { getPracticeBySlug } from '@/server/practice'

export function PracticeCard({
  practice,
  saved,
}: {
  practice: PracticeSummary
  saved: boolean
}) {
  const { push } = useToast()
  const [busy, setBusy] = useState(false)

  async function toggleSaved() {
    setBusy(true)
    try {
      if (saved) {
        await removeSavedBySlug(practice.slug)
        push('Dihapus dari koleksi', 'info')
      } else {
        const detail = await getPracticeBySlug({ data: { slug: practice.slug } })
        if (!detail) throw new Error('Amalan tidak ditemukan')
        await savePractice(detail, detail.lyrics, 0)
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
          params={{ slug: practice.slug }}
          className="min-w-0 flex-1 focus-visible:outline-none"
        >
          <h3 className="font-serif text-lg leading-snug font-semibold text-stone-900 group-hover:text-emerald-800">
            {practice.title}
          </h3>
        </Link>
        <button
          type="button"
          onClick={toggleSaved}
          disabled={busy}
          aria-label={saved ? 'Hapus dari koleksi' : 'Simpan ke koleksi'}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-emerald-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>
      </div>

      {practice.summary ? (
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-stone-500">{practice.summary}</p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
        {practice.category ? <Badge tone="success">{practice.category}</Badge> : null}
        <span className="text-[11px] text-stone-400">{practice.lyricCount} baris</span>
      </div>
    </article>
  )
}
