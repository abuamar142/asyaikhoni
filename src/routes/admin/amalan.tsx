import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { AmalanForm } from '@/components/admin/amalan-form'
import { PageHeader, Panel, RowAction, Toolbar } from '@/components/admin/kit'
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
import type { Amalan, AmalanSummary } from '@/lib/types'
import { deleteAmalan, getAmalanById, listAmalanAdmin } from '@/server/amalan'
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
  const [pendingDelete, setPendingDelete] = useState<AmalanSummary | null>(null)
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

  const filtered = Boolean(search.q || search.aktif)

  function resetFilters() {
    setQuery('')
    void navigate({
      search: () => ({ page: undefined }),
      replace: true,
    })
  }

  async function openEdit(item: AmalanSummary) {
    try {
      const full = await getAmalanById({ data: { id: item.id } })
      if (!full) {
        push('Amalan tidak ditemukan', 'error')
        return
      }
      setEditing(full)
    } catch (cause) {
      push(cause instanceof Error ? cause.message : 'Gagal memuat amalan', 'error')
    }
  }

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
      <PageHeader
        title="Amalan"
        description={
          filtered
            ? `${total} hasil untuk filter ini. Yang berstatus draft tidak tampil di situs publik.`
            : `${total} amalan di katalog. Yang berstatus draft tidak tampil di situs publik.`
        }
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Amalan baru
          </Button>
        }
      />

      <Toolbar>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul atau slug…"
            className="border-transparent bg-stone-50 pl-9 focus:bg-white sm:border-stone-200 sm:bg-white"
            aria-label="Cari amalan"
          />
        </div>
        <Select
          value={search.aktif ?? 'all'}
          onChange={(next) =>
            void navigate({
              search: (prev) => ({
                ...prev,
                aktif: next as Search['aktif'],
                page: undefined,
              }),
              replace: true,
            })
          }
          aria-label="Filter status"
          className="sm:w-[170px]"
          options={[
            { value: 'all', label: 'Semua status' },
            { value: 'true', label: 'Tampil' },
            { value: 'false', label: 'Draft' },
          ]}
        />
        {filtered ? (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="sm:ml-1">
            Reset
          </Button>
        ) : null}
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title={filtered ? 'Tidak ada amalan yang cocok' : 'Belum ada amalan'}
          description={
            filtered
              ? 'Ubah kata kunci atau reset filter untuk melihat seluruh katalog.'
              : 'Buat amalan pertama, lalu susun lirik Arab dan Latinnya.'
          }
          action={
            filtered ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset filter
              </Button>
            ) : (
              <Button onClick={() => setEditing(null)}>Amalan baru</Button>
            )
          }
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">
                Daftar amalan, {total} baris. Kolom dapat digulir di layar sempit.
              </caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="min-w-[240px] px-4 py-2.5 font-semibold">
                    Judul
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold lg:table-cell">
                    Slug
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">
                    Kategori
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold 2xl:table-cell">
                    Lirik
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold 2xl:table-cell">
                    Urutan
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((amalan) => (
                  <tr key={amalan.id} className="transition-colors hover:bg-admin-head/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {amalan.ikonUrl ? (
                          <img
                            src={amalan.ikonUrl}
                            alt=""
                            width={28}
                            height={28}
                            className="h-7 w-7 shrink-0 rounded-md border border-line object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-800">{amalan.judul}</p>
                          {amalan.ringkasan ? (
                            <p className="mt-0.5 max-w-[38ch] truncate text-[11px] text-stone-400">
                              {amalan.ringkasan}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-stone-500 lg:table-cell">
                      {amalan.slug}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-stone-600 md:table-cell">
                      {amalan.kategori || '-'}
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs text-stone-600 2xl:table-cell">
                      {amalan.lyricCount}
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs text-stone-600 2xl:table-cell">
                      {amalan.urutan}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={amalan.aktif ? 'success' : 'neutral'}>
                        {amalan.aktif ? 'Tampil' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-0.5">
                        <RowAction label={`Edit ${amalan.judul}`} onClick={() => void openEdit(amalan)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowAction>
                        <RowAction
                          label={`Hapus ${amalan.judul}`}
                          tone="danger"
                          onClick={() => setPendingDelete(amalan)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowAction>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-4 py-2.5">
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
        </Panel>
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
