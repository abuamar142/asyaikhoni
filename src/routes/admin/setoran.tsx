import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { BookOpenCheck, MonitorSmartphone, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { PageHeader, Panel, RowAction, Toolbar } from '@/components/admin/kit'
import { useToast } from '@/components/providers'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Pagination,
  SearchInput,
} from '@/components/ui'
import { formatSubmissionRange, juzFor } from '@/lib/quran'
import type { Submission } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { deleteSubmission, listSubmissions } from '@/server/submission'

const PAGE_SIZE = 25

type Search = {
  q?: string
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/admin/setoran')({
  validateSearch,
  loaderDeps: ({ search }) => ({ q: search.q, page: search.page ?? 1 }),
  loader: async ({ deps }) => {
    const offset = (deps.page - 1) * PAGE_SIZE
    return listSubmissions({ data: { q: deps.q, limit: PAGE_SIZE, offset } })
  },
  component: SubmissionAdminPage,
})

function SubmissionAdminPage() {
  const { items, total, limit, offset } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/admin/setoran' })
  const router = useRouter()
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [deleting, setDeleting] = useState<Submission | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setQuery(search.q ?? '')
  }, [search.q])

  useEffect(() => {
    if (query.trim() === (search.q ?? '')) return
    const timer = window.setTimeout(() => {
      void navigate({
        search: (prev) => ({ ...prev, q: query.trim() || undefined, page: undefined }),
        replace: true,
      })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query, search.q, navigate])

  const filtered = Boolean(search.q)

  function resetFilter() {
    setQuery('')
    void navigate({ search: () => ({ page: undefined }), replace: true })
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteSubmission({ data: { id: deleting.id } })
      push('Setoran dihapus', 'success')
      setDeleting(null)
      await router.invalidate()
    } catch (cause) {
      push(cause instanceof Error ? cause.message : 'Gagal menghapus setoran', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Setoran"
        description="Catatan setoran yang diisi santri lewat kiosk. Hapus baris yang salah, lalu minta santri mengulang."
        actions={
          <Button
            onClick={() => window.open('/kiosk/setoran', '_blank', 'noopener,noreferrer')}
          >
            <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
            Buka kiosk
          </Button>
        }
      />

      <Toolbar>
        <div className="min-w-0 flex-1">
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Cari setoran"
            placeholder="Cari nama santri atau surah"
          />
        </div>
        {filtered ? (
          <Button variant="ghost" size="sm" onClick={resetFilter} className="sm:ml-1">
            Reset
          </Button>
        ) : null}
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck className="h-5 w-5" aria-hidden="true" />}
          title={filtered ? 'Tidak ada setoran yang cocok' : 'Belum ada setoran'}
          description={
            filtered
              ? 'Ubah kata kunci atau reset filter untuk melihat semua setoran.'
              : 'Buka kiosk di perangkat admin, lalu santri mengisi nama, surah, dan rentang ayat.'
          }
          action={
            filtered ? (
              <Button variant="secondary" onClick={resetFilter}>
                Reset filter
              </Button>
            ) : (
              <Button
                onClick={() =>
                  window.open('/kiosk/setoran', '_blank', 'noopener,noreferrer')
                }
              >
                Buka kiosk
              </Button>
            )
          }
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">
                Daftar setoran, {total} baris. Kolom dapat digulir di layar sempit.
              </caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="min-w-[150px] px-4 py-2.5 font-semibold">
                    Waktu
                  </th>
                  <th scope="col" className="min-w-[170px] px-4 py-2.5 font-semibold">
                    Santri
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold sm:table-cell">
                    Program
                  </th>
                  <th scope="col" className="min-w-[170px] px-4 py-2.5 font-semibold">
                    Setoran
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => {
                  const juz = juzFor(item.surah, item.verseFrom)
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-stone-50/70">
                      <td className="px-4 py-3 whitespace-nowrap text-stone-500">
                        <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-900">{item.studentName}</td>
                      <td className="hidden px-4 py-3 text-stone-600 sm:table-cell">
                        {item.program === 'pptq' ? 'PPTQ' : 'TPQ'}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        <span className="block">
                          {formatSubmissionRange(
                            item.surah,
                            item.verseFrom,
                            item.surahTo,
                            item.verseTo,
                          )}
                        </span>
                        {juz ? (
                          <span className="mt-0.5 block text-[11px] text-stone-500">
                            Juz {juz.no}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <RowAction
                          label={`Hapus setoran ${item.studentName}`}
                          tone="danger"
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </RowAction>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-4 py-3">
            <Pagination
              total={total}
              limit={limit}
              offset={offset}
              onChange={(next) =>
                void navigate({
                  search: (prev) => ({
                    ...prev,
                    page: next === 0 ? undefined : Math.floor(next / limit) + 1,
                  }),
                  replace: true,
                })
              }
            />
          </div>
        </Panel>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus setoran ini?"
        description={
          deleting
            ? `${deleting.studentName}: ${formatSubmissionRange(
                deleting.surah,
                deleting.verseFrom,
                deleting.surahTo,
                deleting.verseTo,
              )}. Baris yang dihapus tidak bisa dikembalikan.`
            : ''
        }
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
