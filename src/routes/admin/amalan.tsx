import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { AmalanForm } from '@/components/admin/amalan-form'
import { useToast } from '@/components/providers'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
} from '@/components/ui'
import type { Amalan } from '@/lib/types'
import { deleteAmalan, listAmalanAdmin } from '@/server/amalan'
import { listKategori } from '@/server/kategori'

const PAGE_SIZE = 25

type Search = {
  q?: string
  aktif?: 'all' | 'true' | 'false'
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    aktif: raw.aktif === 'true' || raw.aktif === 'false' ? raw.aktif : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/admin/amalan')({
  validateSearch,
  loaderDeps: ({ search }) => ({
    q: search.q,
    aktif: search.aktif ?? 'all',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const offset = (deps.page - 1) * PAGE_SIZE
    const [result, categories] = await Promise.all([
      listAmalanAdmin({ data: { q: deps.q, aktif: deps.aktif, limit: PAGE_SIZE, offset } }),
      listKategori(),
    ])
    return { ...result, categories }
  },
  component: AmalanAdminPage,
})

function AmalanAdminPage() {
  const { items, total, limit, offset, categories } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/admin/amalan' })
  const router = useRouter()
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [editing, setEditing] = useState<Amalan | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<Amalan | null>(null)
  const [deleting, setDeleting] = useState(false)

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

  async function handleDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteAmalan({ data: { id: pendingDelete.id } })
      push('Amalan disembunyikan (soft delete)', 'success')
      setPendingDelete(null)
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menghapus', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink">Amalan</h1>
          <p className="mt-1 text-xs text-stone-500">
            {total} amalan di katalog. Yang berstatus draft tidak tampil di situs publik.
          </p>
        </div>
        <Button onClick={() => setEditing(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Amalan baru
        </Button>
      </div>

      <div className="rounded-2xl border border-line bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul atau slug…"
              className="pl-9"
              aria-label="Cari amalan"
            />
          </div>
          <Select
            value={search.aktif ?? 'all'}
            onChange={(event) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  aktif: event.target.value as Search['aktif'],
                  page: undefined,
                }),
                replace: true,
              })
            }
            aria-label="Filter status"
            className="sm:w-40"
          >
            <option value="all">Semua status</option>
            <option value="true">Tampil</option>
            <option value="false">Draft</option>
          </Select>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Belum ada amalan"
          description="Buat amalan pertama atau ubah filter pencarian."
          action={<Button onClick={() => setEditing(null)}>Amalan baru</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-stone-50 text-[11px] tracking-wide text-stone-500 uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Judul</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Lirik</th>
                  <th className="px-4 py-3 font-semibold">Urutan</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((amalan) => (
                  <tr key={amalan.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">{amalan.judul}</p>
                      {amalan.ringkasan ? (
                        <p className="mt-0.5 max-w-[320px] truncate text-[11px] text-stone-400">{amalan.ringkasan}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-500">{amalan.slug}</td>
                    <td className="px-4 py-3 text-xs text-stone-600">{amalan.kategori || '—'}</td>
                    <td className="px-4 py-3 text-xs text-stone-600">{amalan.lyrics.length}</td>
                    <td className="px-4 py-3 text-xs text-stone-600">{amalan.urutan}</td>
                    <td className="px-4 py-3">
                      <Badge tone={amalan.aktif ? 'success' : 'neutral'}>
                        {amalan.aktif ? 'Tampil' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(amalan)}
                          aria-label={`Edit ${amalan.judul}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPendingDelete(amalan)}
                          aria-label={`Hapus ${amalan.judul}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-4 py-3">
            <Pagination
              total={total}
              limit={limit}
              offset={offset}
              onChange={(nextOffset) =>
                void navigate({
                  search: (prev) => ({ ...prev, page: Math.floor(nextOffset / limit) + 1 }),
                })
              }
            />
          </div>
        </div>
      )}

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? `Edit ${editing.judul}` : 'Amalan baru'}
        wide
      >
        {editing !== undefined ? (
          <AmalanForm
            amalan={editing}
            categories={categories}
            onCancel={() => setEditing(undefined)}
            onDone={async () => {
              setEditing(undefined)
              await router.invalidate()
            }}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={pendingDelete != null}
        title="Hapus amalan?"
        description={`${pendingDelete?.judul ?? ''} akan disembunyikan dari situs dan admin (soft delete). Link share lama tetap bisa menampilkan liriknya.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}