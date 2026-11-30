import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { SantriForm } from '@/components/admin/santri-form'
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
import type { Santri } from '@/lib/types'
import { formatDate, formatPhone } from '@/lib/utils'
import { deleteSantri, listSantri } from '@/server/santri'

const PAGE_SIZE = 25

type Search = {
  q?: string
  program?: 'all' | 'pptq' | 'tpq'
  aktif?: 'all' | 'true' | 'false'
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    program: raw.program === 'pptq' || raw.program === 'tpq' ? raw.program : undefined,
    aktif: raw.aktif === 'true' || raw.aktif === 'false' ? raw.aktif : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/admin/santri')({
  validateSearch,
  loaderDeps: ({ search }) => ({
    q: search.q,
    program: search.program ?? 'all',
    aktif: search.aktif ?? 'all',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const offset = (deps.page - 1) * PAGE_SIZE
    return listSantri({
      data: { q: deps.q, program: deps.program, aktif: deps.aktif, limit: PAGE_SIZE, offset },
    })
  },
  component: SantriAdminPage,
})

function SantriAdminPage() {
  const { items, total, limit, offset } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/admin/santri' })
  const router = useRouter()
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [editing, setEditing] = useState<Santri | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<Santri | null>(null)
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
      await deleteSantri({ data: { id: pendingDelete.id } })
      push('Santri dihapus (soft delete)', 'success')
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
          <h1 className="font-serif text-2xl font-semibold text-ink">Data santri</h1>
          <p className="mt-1 text-xs text-stone-500">
            {total} santri tercatat. NIK dan nomor HP tidak pernah tampil di halaman publik.
          </p>
        </div>
        <Button onClick={() => setEditing(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah santri
        </Button>
      </div>

      <div className="rounded-2xl border border-line bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-2 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, orang tua, atau nomor HP…"
              className="pl-9"
              aria-label="Cari santri"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select
              value={search.program ?? 'all'}
              onChange={(event) =>
                void navigate({
                  search: (prev) => ({
                    ...prev,
                    program: event.target.value as Search['program'],
                    page: undefined,
                  }),
                  replace: true,
                })
              }
              aria-label="Filter program"
              className="sm:w-36"
            >
              <option value="all">Semua program</option>
              <option value="pptq">PPTQ</option>
              <option value="tpq">TPQ</option>
            </Select>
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
              className="sm:w-36"
            >
              <option value="all">Semua status</option>
              <option value="true">Aktif</option>
              <option value="false">Tidak aktif</option>
            </Select>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Belum ada santri"
          description="Tambahkan santri pertama, atau ubah filter pencarian."
          action={<Button onClick={() => setEditing(null)}>Tambah santri</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-stone-50 text-[11px] tracking-wide text-stone-500 uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Program</th>
                  <th className="px-4 py-3 font-semibold">Orang tua</th>
                  <th className="px-4 py-3 font-semibold">Lahir</th>
                  <th className="px-4 py-3 font-semibold">HP</th>
                  <th className="px-4 py-3 font-semibold">Masuk</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((santri) => (
                  <tr key={santri.id} className="align-top hover:bg-stone-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">{santri.nama}</p>
                      {santri.catatan ? (
                        <p className="mt-0.5 max-w-[220px] text-[11px] leading-relaxed text-amber-700">
                          {santri.catatan}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={santri.program === 'pptq' ? 'brand' : 'neutral'}>
                        {santri.program.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">
                      <p>{santri.ayahNama || '—'}</p>
                      <p className="text-stone-400">{santri.ibuNama || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">
                      <p>{formatDate(santri.tanggalLahir)}</p>
                      <p className="text-stone-400">{santri.tempatLahir || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-600">
                      {formatPhone(santri.noHp)}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{santri.tahunMasuk ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge tone={santri.aktif ? 'success' : 'neutral'}>
                        {santri.aktif ? 'Aktif' : 'Alumni'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(santri)}
                          aria-label={`Edit ${santri.nama}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPendingDelete(santri)}
                          aria-label={`Hapus ${santri.nama}`}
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
        title={editing ? `Edit ${editing.nama}` : 'Tambah santri'}
        wide
      >
        {editing !== undefined ? (
          <SantriForm
            santri={editing}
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
        title="Hapus santri?"
        description={`Data ${pendingDelete?.nama ?? ''} akan disembunyikan dari daftar (soft delete). Data tetap tersimpan di database.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}