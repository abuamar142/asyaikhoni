import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { ClipboardList, Eye, Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import { PageHeader, Panel, RowAction, Toolbar } from '@/components/admin/kit'
import { useToast } from '@/components/providers'
import { Badge, Button, EmptyState, Input, Modal, Pagination, Select, Textarea } from '@/components/ui'
import type { Registration, RegistrationStatus } from '@/lib/types'
import { formatDate, formatPhone } from '@/lib/utils'
import {
  approveRegistration,
  listRegistrations,
  rejectRegistration,
} from '@/server/registration'

const PAGE_SIZE = 25

type Search = {
  q?: string
  status?: 'all' | RegistrationStatus
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    status:
      raw.status === 'all' ||
      raw.status === 'pending' ||
      raw.status === 'approved' ||
      raw.status === 'rejected'
        ? raw.status
        : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/admin/pendaftaran')({
  validateSearch,
  loaderDeps: ({ search }) => ({
    q: search.q,
    status: search.status ?? 'pending',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const offset = (deps.page - 1) * PAGE_SIZE
    return listRegistrations({
      data: { q: deps.q, status: deps.status, limit: PAGE_SIZE, offset },
    })
  },
  component: RegistrationAdminPage,
})

const STATUS_LABEL: Record<RegistrationStatus, string> = {
  pending: 'Baru',
  approved: 'Disetujui',
  rejected: 'Ditolak',
}

const STATUS_TONE: Record<RegistrationStatus, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
}

function RegistrationAdminPage() {
  const { items, total, limit, offset } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/admin/pendaftaran' })
  const router = useRouter()
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [selected, setSelected] = useState<Registration | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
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

  const status = search.status ?? 'pending'
  const filtered = Boolean(search.q || search.status)

  function resetFilters() {
    setQuery('')
    void navigate({ search: () => ({ page: undefined }), replace: true })
  }

  function closeDetail() {
    setSelected(null)
    setRejecting(false)
    setReason('')
  }

  async function handleApprove() {
    if (!selected) return
    setBusy(true)
    try {
      await approveRegistration({ data: { id: selected.id } })
      push('Pendaftaran disetujui, santri sudah ditambahkan', 'success')
      closeDetail()
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menyetujui', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleReject() {
    if (!selected) return
    if (reason.trim().length < 3) {
      push('Tulis alasan penolakan minimal 3 karakter', 'error')
      return
    }
    setBusy(true)
    try {
      await rejectRegistration({ data: { id: selected.id, adminNotes: reason.trim() } })
      push('Pendaftaran ditolak', 'success')
      closeDetail()
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menolak', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pendaftaran"
        description={
          status === 'pending'
            ? `${total} pendaftaran menunggu ditinjau. Setujui untuk memasukkan data ke daftar santri.`
            : `${total} pendaftaran pada filter ini.`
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
            placeholder="Cari nama, kode, atau nomor HP…"
            className="border-transparent bg-stone-50 pl-9 focus:bg-white sm:border-stone-200 sm:bg-white"
            aria-label="Cari pendaftaran"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={status}
            onChange={(next) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  status: next as Search['status'],
                  page: undefined,
                }),
                replace: true,
              })
            }
            aria-label="Filter status pendaftaran"
            className="sm:w-[172px]"
            options={[
              { value: 'pending', label: 'Menunggu' },
              { value: 'approved', label: 'Disetujui' },
              { value: 'rejected', label: 'Ditolak' },
              { value: 'all', label: 'Semua status' },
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
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          title={search.q || search.status ? 'Tidak ada pendaftaran yang cocok' : 'Belum ada pendaftaran'}
          description={
            status === 'pending'
              ? 'Pendaftaran dari form publik akan muncul di sini untuk ditinjau.'
              : 'Ubah filter atau reset untuk melihat pendaftaran lain.'
          }
          action={
            filtered ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset filter
              </Button>
            ) : null
          }
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">
                Daftar pendaftaran santri, {total} baris.
              </caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Kode
                  </th>
                  <th scope="col" className="min-w-[200px] px-4 py-2.5 font-semibold">
                    Nama
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Program
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 font-semibold whitespace-nowrap lg:table-cell"
                  >
                    HP
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 font-semibold whitespace-nowrap sm:table-cell"
                  >
                    Dikirim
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
                {items.map((item) => (
                  <tr key={item.id} className="align-top transition-colors hover:bg-admin-head/70">
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-stone-600">
                      {item.code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">{item.name}</p>
                      {item.notes ? (
                        <p className="mt-0.5 max-w-[36ch] text-[11px] leading-relaxed text-stone-500">
                          {item.notes}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={item.program === 'pptq' ? 'brand' : 'neutral'}>
                        {item.program.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs whitespace-nowrap text-stone-600 lg:table-cell">
                      {formatPhone(item.phone)}
                    </td>
                    <td className="tabular hidden px-4 py-3 text-xs whitespace-nowrap text-stone-600 sm:table-cell">
                      {formatDate(item.createdAt.slice(0, 10))}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end">
                        <RowAction
                          label={`Lihat pendaftaran ${item.name}`}
                          onClick={() => {
                            setSelected(item)
                            setRejecting(false)
                            setReason('')
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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
        open={selected !== null}
        onClose={closeDetail}
        title={selected ? `Pendaftaran ${selected.code}` : 'Pendaftaran'}
        wide
        footer={
          selected ? (
            selected.status === 'pending' ? (
              rejecting ? (
                <>
                  <Button variant="secondary" onClick={() => setRejecting(false)} disabled={busy}>
                    Batal
                  </Button>
                  <Button variant="danger" onClick={() => void handleReject()} disabled={busy}>
                    {busy ? 'Memproses…' : 'Tolak pendaftaran'}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="secondary" onClick={() => setRejecting(true)} disabled={busy}>
                    Tolak
                  </Button>
                  <Button onClick={() => void handleApprove()} disabled={busy}>
                    {busy ? 'Memproses…' : 'Setujui'}
                  </Button>
                </>
              )
            ) : (
              <Button variant="secondary" onClick={closeDetail}>
                Tutup
              </Button>
            )
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
              <span className="text-xs text-stone-500">
                Dikirim {formatDate(selected.createdAt.slice(0, 10))}
              </span>
            </div>

            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ['Nama', selected.name],
                ['Program', selected.program === 'pptq' ? 'PPTQ (mondok)' : 'TPQ (belajar)'],
                ['NIK', selected.nik || '-'],
                [
                  'Tempat, tanggal lahir',
                  [selected.birthPlace, formatDate(selected.birthDate)]
                    .filter((part) => part && part !== '-')
                    .join(', ') || '-',
                ],
                [
                  'Jenis kelamin',
                  selected.gender === 'M'
                    ? 'Laki-laki'
                    : selected.gender === 'F'
                      ? 'Perempuan'
                      : '-',
                ],
                ['No. HP / WhatsApp', formatPhone(selected.phone)],
                [
                  'Ayah',
                  [selected.fatherName, selected.fatherStatus.replace(/_/g, ' ')]
                    .filter(Boolean)
                    .join(' · ') || '-',
                ],
                [
                  'Ibu',
                  [selected.motherName, selected.motherStatus.replace(/_/g, ' ')]
                    .filter(Boolean)
                    .join(' · ') || '-',
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                    {label}
                  </dt>
                  <dd className="mt-0.5 text-stone-800">{value}</dd>
                </div>
              ))}
            </dl>

            {selected.notes ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2">
                <p className="text-[11px] font-semibold tracking-wide text-amber-800 uppercase">
                  Catatan pendaftar
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">{selected.notes}</p>
              </div>
            ) : null}

            {selected.adminNotes ? (
              <div className="rounded-lg border border-line bg-stone-50 px-3 py-2">
                <p className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Catatan peninjau
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {selected.adminNotes}
                </p>
              </div>
            ) : null}

            {selected.status === 'approved' ? (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-900">
                Sudah disetujui. Data santri tercatat di menu Data santri dengan NIK dan nomor HP
                yang sama.
              </p>
            ) : null}

            {rejecting ? (
              <Textarea
                id="rejection_reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Alasan penolakan, misalnya berkas tidak lengkap atau di luar kuota."
                aria-label="Alasan penolakan"
              />
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
