import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'
import { Search, ShieldCheck, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useToast } from '@/components/providers'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Badge, Button, EmptyState, Field, Input, Modal, Pagination, Select } from '@/components/ui'
import type { PublicStudent, PublicStudentDetail } from '@/lib/types'
import { formatDate } from '@/lib/utils'
import { getPublicStudentDetail, listPublicStudents } from '@/server/public-students'

type Search = {
  q?: string
  status?: 'active' | 'inactive'
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 80) : undefined,
    status: raw.status === 'active' || raw.status === 'inactive' ? raw.status : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/santri')({
  validateSearch,
  loaderDeps: ({ search }): { q?: string; status: 'all' | 'active' | 'inactive'; page: number } => ({
    q: search.q,
    status: search.status ?? 'all',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const result = await listPublicStudents({
      data: { q: deps.q, status: deps.status, page: deps.page },
    })
    if (!result.enabled) throw notFound()
    return result
  },
  head: () => ({
    meta: [
      { title: 'Daftar Santri · PPTQ Asy-Syaikhoni' },
      {
        name: 'description',
        content:
          'Daftar santri PPTQ Asy-Syaikhoni untuk mengecek apakah calon santri sudah tercatat di pondok. Data pribadi tidak ditampilkan.',
      },
      { name: 'robots', content: 'noindex, nofollow' },
      { property: 'og:title', content: 'Daftar Santri · PPTQ Asy-Syaikhoni' },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/santri' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/santri' }],
  }),
  component: PublicStudentsPage,
})

function PublicStudentsPage() {
  const { items, total, page, pageSize } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/santri' })
  const { push } = useToast()
  const [query, setQuery] = useState(search.q ?? '')
  const [lookupOpen, setLookupOpen] = useState(false)
  const [nik, setNik] = useState('')
  const [nikBusy, setNikBusy] = useState(false)
  const [nikError, setNikError] = useState<string | null>(null)
  const [detail, setDetail] = useState<PublicStudentDetail | null>(null)
  const [searched, setSearched] = useState(false)
  const [selected, setSelected] = useState<PublicStudent | null>(null)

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

  const offset = (page - 1) * pageSize
  const filtered = Boolean(search.q || search.status)

  function openLookup(student: PublicStudent) {
    setSelected(student)
    setNik('')
    setNikError(null)
    setDetail(null)
    setSearched(false)
    setLookupOpen(true)
  }

  function closeLookup() {
    setLookupOpen(false)
    setNikBusy(false)
  }

  async function handleLookup(event: React.FormEvent) {
    event.preventDefault()
    if (!selected) return
    if (nik.length !== 16) {
      setNikError('NIK harus 16 digit angka.')
      return
    }
    setNikBusy(true)
    setNikError(null)
    setDetail(null)
    setSearched(false)
    try {
      const result = await getPublicStudentDetail({ data: { id: selected.id, nik } })
      if ('enabled' in result) {
        setNikError('Halaman daftar santri publik sedang dimatikan.')
        return
      }
      if (result.found) {
        setDetail(result.student)
        push('Data santri ditemukan', 'success')
      }
    } catch (error) {
      setNikError(
        error instanceof Error
          ? error.message.replace(/^Error:\s*/, '')
          : 'Pencarian gagal. Coba lagi.',
      )
    } finally {
      setNikBusy(false)
      setSearched(true)
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <section className="border-b border-line bg-gradient-to-br from-emerald-50 via-paper to-amber-50">
          <div className="mx-auto max-w-[1080px] px-5 py-10 sm:px-6 sm:py-14">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">
              Daftar santri
            </p>
            <h1 className="mt-4 max-w-2xl font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              Santri yang sudah <em className="font-light text-emerald-800 italic">tercatat</em>.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
              Halaman ini untuk mengecek apakah calon santri sudah masuk daftar pondok. Nama,
              program, tahun masuk, dan status ditampilkan; data pribadi seperti nomor HP dan nama
              orang tua tidak. Klik salah satu baris untuk melihat detail dengan NIK.
            </p>
          </div>
        </section>

        <section className="bg-paper">
          <div className="mx-auto max-w-[1080px] px-5 py-10 sm:px-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari nama santri…"
                    aria-label="Cari nama santri"
                    className="pl-9"
                  />
                </div>
                <Select
                  value={search.status ?? 'all'}
                  onChange={(next) =>
                    void navigate({
                      search: (prev) => ({
                        ...prev,
                        status:
                          next === 'active' || next === 'inactive'
                            ? (next as 'active' | 'inactive')
                            : undefined,
                        page: undefined,
                      }),
                    })
                  }
                  options={[
                    { value: 'all', label: 'Semua status' },
                    { value: 'active', label: 'Aktif' },
                    { value: 'inactive', label: 'Nonaktif / alumni' },
                  ]}
                  aria-label="Filter status santri"
                  className="sm:w-52"
                />
              </div>

              {items.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <caption className="sr-only">
                      Daftar santri, {total} baris. Kolom dapat digulir di layar sempit.
                    </caption>
                    <thead className="border-b border-line bg-stone-50 text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                      <tr>
                        <th scope="col" className="min-w-[190px] px-4 py-2.5 font-semibold">
                          Nama
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold">
                          Program
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold whitespace-nowrap">
                          Tahun masuk
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {items.map((student) => (
                        <tr
                          key={student.id}
                          tabIndex={0}
                          aria-label={`Lihat detail ${student.name}`}
                          onClick={() => openLookup(student)}
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter' && event.key !== ' ') return
                            event.preventDefault()
                            openLookup(student)
                          }}
                          className="cursor-pointer transition-colors hover:bg-emerald-50/40 focus-visible:bg-emerald-50/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600"
                        >
                          <td className="px-4 py-3 font-semibold text-stone-800">{student.name}</td>
                          <td className="px-4 py-3">
                            <Badge tone={student.program === 'pptq' ? 'brand' : 'neutral'}>
                              {student.program.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="tabular px-4 py-3 text-xs text-stone-600">
                            {student.entryYear ?? '-'}
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone={student.active ? 'success' : 'neutral'}>
                              <span className="whitespace-nowrap">
                                {student.active ? 'Aktif' : 'Alumni'}
                              </span>
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4">
                  <EmptyState
                    icon={<UsersRound className="h-5 w-5" aria-hidden="true" />}
                    title="Tidak ada santri yang cocok"
                    description="Coba nama lain, atau ubah filter status. Kalau nama belum muncul, hubungi pengurus untuk memastikan pendaftaran."
                    action={
                      filtered ? (
                        <Button
                          variant="secondary"
                          onClick={() => void navigate({ search: () => ({}) })}
                        >
                          Reset pencarian
                        </Button>
                      ) : undefined
                    }
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[11px] text-stone-500">
                <span>
                  {filtered ? `${total} hasil untuk filter ini` : `${total} santri tercatat`}
                </span>
                <Pagination
                  total={total}
                  limit={pageSize}
                  offset={offset}
                  onChange={(nextOffset) =>
                    void navigate({
                      search: (prev) => ({
                        ...prev,
                        page:
                          nextOffset <= 0 ? undefined : Math.floor(nextOffset / pageSize) + 1,
                      }),
                    })
                  }
                />
              </div>
            </div>

            <div className="mt-5 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-emerald-900">
                Halaman ini tidak diindeks mesin pencari dan NIK yang kamu masukkan tidak
                disimpan. Pencarian NIK hanya mengembalikan nama, program, status, dan data
                kelahiran; nomor HP, nama orang tua, dan catatan pengurus tidak ikut. Santri yang
                namanya tidak muncul bisa jadi sedang disembunyikan pengurus, hubungi pondok lewat
                WhatsApp untuk pengecekan resmi.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />

      <Modal open={lookupOpen} onClose={closeLookup} title="Detail santri">
        <form onSubmit={handleLookup} className="space-y-4">
          {selected && !detail ? (
            <div className="rounded-xl border border-line bg-stone-50 px-4 py-3">
              <p className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                Santri dipilih
              </p>
              <p className="mt-0.5 font-semibold text-stone-900">{selected.name}</p>
              <p className="mt-0.5 text-xs text-stone-500">
                {selected.program.toUpperCase()} · {selected.entryYear ?? '-'} ·{' '}
                {selected.active ? 'Aktif' : 'Alumni'}
              </p>
            </div>
          ) : null}
          <Field
            label="NIK santri"
            htmlFor="public_nik"
            hint="Masukkan 16 digit NIK santri ini untuk melihat data kelahirannya. NIK tidak disimpan."
          >
            <Input
              id="public_nik"
              inputMode="numeric"
              autoComplete="off"
              maxLength={16}
              value={nik}
              onChange={(event) => setNik(event.target.value.replace(/\D/g, '').slice(0, 16))}
              placeholder="3518xxxxxxxxxxxx"
              autoFocus
            />
          </Field>

          {nikError ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {nikError}
            </p>
          ) : null}

          {detail ? (
            <dl className="grid gap-x-4 gap-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-semibold tracking-wide text-emerald-800 uppercase">
                  Nama
                </dt>
                <dd className="mt-0.5 font-semibold text-stone-900">{detail.name}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Program
                </dt>
                <dd className="mt-0.5 text-stone-800">{detail.program.toUpperCase()}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Status
                </dt>
                <dd className="mt-0.5">
                  <Badge tone={detail.active ? 'success' : 'neutral'}>
                    {detail.active ? 'Aktif' : 'Alumni'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Tahun masuk
                </dt>
                <dd className="tabular mt-0.5 text-stone-800">{detail.entryYear ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Jenis kelamin
                </dt>
                <dd className="mt-0.5 text-stone-800">
                  {detail.gender === 'M'
                    ? 'Laki-laki'
                    : detail.gender === 'F'
                      ? 'Perempuan'
                      : '-'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Tempat lahir
                </dt>
                <dd className="mt-0.5 text-stone-800">{detail.birthPlace || '-'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  Tanggal lahir
                </dt>
                <dd className="mt-0.5 text-stone-800">{formatDate(detail.birthDate)}</dd>
              </div>
            </dl>
          ) : null}

          {searched && !detail && !nikError ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              NIK tidak ditemukan di daftar publik. Periksa kembali 16 digit NIK. Kalau datanya
              memang belum ada, hubungi pengurus pondok lewat WhatsApp.
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button variant="secondary" onClick={closeLookup} disabled={nikBusy}>
              Tutup
            </Button>
            <Button type="submit" disabled={nikBusy || nik.length !== 16}>
              {nikBusy ? 'Mencari…' : 'Cari data'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
