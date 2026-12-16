import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { EyeOff, Pencil, Plus, Search, Trash2, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'

import { PageHeader, Panel, RowAction, Toolbar } from '@/components/admin/kit'
import { StudentForm } from '@/components/admin/student-form'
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
import type { Student } from '@/lib/types'
import { formatDate, formatPhone } from '@/lib/utils'
import { deleteStudent, listStudents } from '@/server/student'

const PAGE_SIZE = 25

type Search = {
  q?: string
  program?: 'all' | 'pptq' | 'tpq'
  active?: 'all' | 'true' | 'false'
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    program: raw.program === 'pptq' || raw.program === 'tpq' ? raw.program : undefined,
    active: raw.active === 'true' || raw.active === 'false' ? raw.active : undefined,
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
    active: search.active ?? 'all',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const offset = (deps.page - 1) * PAGE_SIZE
    return listStudents({
      data: { q: deps.q, program: deps.program, active: deps.active, limit: PAGE_SIZE, offset },
    })
  },
  component: StudentAdminPage,
})

function StudentAdminPage() {
  const { items, total, limit, offset } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/admin/santri' })
  const router = useRouter()
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [editing, setEditing] = useState<Student | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<Student | null>(null)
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

  const filtered = Boolean(search.q || search.program || search.active)

  function resetFilters() {
    setQuery('')
    void navigate({
      search: () => ({ page: undefined }),
      replace: true,
    })
  }

  async function handleDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteStudent({ data: { id: pendingDelete.id } })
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
      <PageHeader
        title="Data santri"
        description={
          filtered
            ? `${total} hasil untuk filter ini. NIK dan nomor HP tidak pernah tampil di halaman publik.`
            : `${total} santri tercatat. NIK dan nomor HP tidak pernah tampil di halaman publik.`
        }
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah santri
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
            placeholder="Cari nama, orang tua, atau nomor HP…"
            className="border-transparent bg-stone-50 pl-9 focus:bg-white sm:border-stone-200 sm:bg-white"
            aria-label="Cari santri"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={search.program ?? 'all'}
            onChange={(next) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  program: next as Search['program'],
                  page: undefined,
                }),
                replace: true,
              })
            }
            aria-label="Filter program"
            className="sm:w-[172px]"
            options={[
              { value: 'all', label: 'Semua program' },
              { value: 'pptq', label: 'PPTQ' },
              { value: 'tpq', label: 'TPQ' },
            ]}
          />
          <Select
            value={search.active ?? 'all'}
            onChange={(next) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  active: next as Search['active'],
                  page: undefined,
                }),
                replace: true,
              })
            }
            aria-label="Filter status"
            className="sm:w-[172px]"
            options={[
              { value: 'all', label: 'Semua status' },
              { value: 'true', label: 'Aktif' },
              { value: 'false', label: 'Tidak aktif' },
            ]}
          />
        </div>
        {filtered ? (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="sm:ml-1">
            Reset
          </Button>
        ) : null}
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="h-5 w-5" aria-hidden="true" />}
          title={filtered ? 'Tidak ada santri yang cocok' : 'Belum ada santri'}
          description={
            filtered
              ? 'Ubah kata kunci atau reset filter untuk melihat semua santri.'
              : 'Tambahkan santri pertama untuk mulai mengelola data PPTQ dan TPQ.'
          }
          action={
            filtered ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset filter
              </Button>
            ) : (
              <Button onClick={() => setEditing(null)}>Tambah santri</Button>
            )
          }
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">
                Daftar santri, {total} baris. Kolom dapat digulir di layar sempit.
              </caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="min-w-[200px] px-4 py-2.5 font-semibold">
                    Nama
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Program
                  </th>
                  <th
                    scope="col"
                    className="hidden min-w-[170px] px-4 py-2.5 font-semibold md:table-cell lg:hidden xl:table-cell"
                  >
                    Orang tua
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold xl:table-cell">
                    Lahir
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 font-semibold whitespace-nowrap lg:table-cell"
                  >
                    HP
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold 2xl:table-cell">
                    Masuk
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
                {items.map((student) => (
                  <tr
                    key={student.id}
                    className="align-top transition-colors hover:bg-admin-head/70"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">{student.name}</p>
                      {student.hideFromPublic ? (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-stone-500">
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                          Disembunyikan dari publik
                        </p>
                      ) : null}
                      {student.notes ? (
                        <p className="mt-0.5 max-w-[24ch] text-[11px] leading-relaxed text-amber-700">
                          {student.notes}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={student.program === 'pptq' ? 'brand' : 'neutral'}>
                        {student.program.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="hidden px-4 py-3 text-xs leading-relaxed text-stone-600 md:table-cell lg:hidden xl:table-cell">
                      {student.fatherName ? <p>{student.fatherName}</p> : null}
                      {student.motherName ? (
                        <p className="text-stone-400">{student.motherName}</p>
                      ) : null}
                      {!student.fatherName && !student.motherName ? (
                        <span className="text-stone-400">-</span>
                      ) : null}
                    </td>
                    <td className="hidden px-4 py-3 text-xs leading-relaxed text-stone-600 xl:table-cell">
                      <p className="tabular">{formatDate(student.birthDate)}</p>
                      {student.birthPlace ? (
                        <p className="text-stone-400">{student.birthPlace}</p>
                      ) : null}
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs whitespace-nowrap text-stone-600 lg:table-cell">
                      {formatPhone(student.phone)}
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs text-stone-600 2xl:table-cell">
                      {student.entryYear ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={student.active ? 'success' : 'neutral'}>
                        <span className="whitespace-nowrap">
                          {student.active ? 'Aktif' : 'Alumni'}
                        </span>
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-0.5">
                        <RowAction label={`Edit ${student.name}`} onClick={() => setEditing(student)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowAction>
                        <RowAction
                          label={`Hapus ${student.name}`}
                          tone="danger"
                          onClick={() => setPendingDelete(student)}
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
        title={editing ? `Edit ${editing.name}` : 'Tambah santri'}
        wide
      >
        {editing !== undefined ? (
          <StudentForm
            student={editing}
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
        description={`Data ${pendingDelete?.name ?? ''} akan disembunyikan dari daftar (soft delete). Data tetap tersimpan di database.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
