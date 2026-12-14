import { createFileRoute, redirect } from '@tanstack/react-router'
import { CheckCircle2, ChevronRight, UserRound } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'

import { Button, EmptyState, Field, Input, SearchInput, Select } from '@/components/ui'
import {
  findSurah,
  formatSetoranRange,
  searchSurah,
  suggestSetoran,
  validateSetoranRange,
} from '@/lib/quran'
import type { SantriKiosk, Setoran, SetoranTerakhir } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { getSession } from '@/server/auth-fns'
import { createSetoran, getSetoranTerakhir, listSantriKiosk } from '@/server/setoran'

const PROGRAM_LABEL: Record<SantriKiosk['program'], string> = {
  pptq: 'PPTQ',
  tpq: 'TPQ',
}

function opsiSurah(query: string, terpilih: number): { value: string; label: string }[] {
  const cocok = searchSurah(query)
  const dipilih = terpilih ? findSurah(terpilih) : undefined
  const daftar =
    dipilih && !cocok.some((surah) => surah.no === dipilih.no) ? [dipilih, ...cocok] : cocok
  return daftar.map((surah) => ({
    value: String(surah.no),
    label: `${surah.no}. ${surah.nama}`,
  }))
}

type Langkah = 'pilih' | 'isi' | 'sukses'

export const Route = createFileRoute('/kiosk/setoran')({
  beforeLoad: async ({ location }) => {
    const session = await getSession()
    if (!session?.isAdmin) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  loader: async () => ({ santri: await listSantriKiosk() }),
  head: () => ({
    meta: [
      { title: 'Kiosk Setoran · PPTQ Asy-Syaikhoni' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: KioskSetoranPage,
})

function KioskSetoranPage() {
  const { santri } = Route.useLoaderData()
  const [langkah, setLangkah] = useState<Langkah>('pilih')
  const [selected, setSelected] = useState<SantriKiosk | null>(null)
  const [query, setQuery] = useState('')
  const [surahQuery, setSurahQuery] = useState('')
  const [surahAkhirQuery, setSurahAkhirQuery] = useState('')
  const [surah, setSurah] = useState('')
  const [surahSampai, setSurahSampai] = useState('')
  const [ayatDari, setAyatDari] = useState('')
  const [ayatSampai, setAyatSampai] = useState('')
  const [last, setLast] = useState<SetoranTerakhir | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [catatan, setCatatan] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<Setoran | null>(null)
  const requestRef = useRef(0)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return santri
    return santri.filter((item) => item.nama.toLowerCase().includes(term))
  }, [query, santri])

  const surahNo = Number(surah)
  const surahSampaiNo = Number(surahSampai)
  const surahDipilih = surahNo ? findSurah(surahNo) : undefined
  const surahAkhirDipilih = surahSampaiNo ? findSurah(surahSampaiNo) : undefined

  const opsiSurahAwal = useMemo(
    () => opsiSurah(surahQuery, surahNo),
    [surahQuery, surahNo],
  )
  const opsiSurahAkhir = useMemo(
    () => opsiSurah(surahAkhirQuery, surahSampaiNo),
    [surahAkhirQuery, surahSampaiNo],
  )

  async function pilihSantri(item: SantriKiosk) {
    const request = requestRef.current + 1
    requestRef.current = request
    setSelected(item)
    setLangkah('isi')
    setSurahQuery('')
    setSurahAkhirQuery('')
    setSurah('')
    setSurahSampai('')
    setAyatDari('')
    setAyatSampai('')
    setLast(null)
    setCatatan(null)
    setError(null)
    setSaved(null)
    setMemuat(true)

    try {
      const terakhir = await getSetoranTerakhir({ data: { santri_id: item.id } })
      if (requestRef.current !== request) return
      setLast(terakhir)

      const saran = suggestSetoran(
        terakhir ? { surah: terakhir.surahSampai, ayat: terakhir.ayatSampai } : null,
      )
      if (saran) {
        setSurah(String(saran.surah))
        setSurahSampai(String(saran.surahSampai))
        setAyatDari(String(saran.ayatDari))
        setAyatSampai(String(saran.ayatSampai))
        if (!terakhir) {
          setCatatan('Belum ada setoran sebelumnya. Mulai dari Al-Fatihah 1.')
        }
      } else {
        setCatatan('Setoran sebelumnya sudah sampai An-Nas 6. Pilih surah dan ayat manual.')
      }
    } catch (cause) {
      if (requestRef.current === request) {
        setError(cause instanceof Error ? cause.message : 'Gagal memuat setoran sebelumnya.')
      }
    } finally {
      if (requestRef.current === request) setMemuat(false)
    }
  }

  function reset() {
    requestRef.current += 1
    setLangkah('pilih')
    setSelected(null)
    setQuery('')
    setSurahQuery('')
    setSurahAkhirQuery('')
    setSurah('')
    setSurahSampai('')
    setAyatDari('')
    setAyatSampai('')
    setLast(null)
    setMemuat(false)
    setCatatan(null)
    setError(null)
    setSaved(null)
  }

  function pilihSurahAwal(next: string) {
    if (next === surah) return
    setSurah(next)
    setError(null)
    const surahBaru = findSurah(Number(next))
    if (!surahBaru) return
    setAyatDari('1')
    if (!surahSampai || surahSampai === surah) {
      setSurahSampai(next)
      setAyatSampai(String(Math.min(surahBaru.ayat, 2)))
    }
  }

  function pilihSurahAkhir(next: string) {
    if (next === surahSampai) return
    setSurahSampai(next)
    setError(null)
    if (next === surah) {
      const ayatAwal = Number(ayatDari) || 1
      const surahAwal = findSurah(Number(surah))
      setAyatSampai(String(Math.min(surahAwal?.ayat ?? ayatAwal, ayatAwal + 1)))
    } else {
      setAyatSampai('1')
    }
  }

  function ubahAyatDari(next: string) {
    const bersih = next.replace(/\D/g, '').slice(0, 3)
    setAyatDari(bersih)
    setError(null)
    const surahAwal = findSurah(Number(surah))
    const ayat = Number(bersih)
    if (
      surahAwal &&
      ayat >= 1 &&
      ayat <= surahAwal.ayat &&
      surahSampai === surah &&
      Number(ayatSampai) < ayat
    ) {
      setAyatSampai(String(Math.min(surahAwal.ayat, ayat + 1)))
    }
  }

  function ubahAyatSampai(next: string) {
    setAyatSampai(next.replace(/\D/g, '').slice(0, 3))
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    if (!surah || !surahSampai) {
      setError('Pilih surah awal dan surah akhir.')
      return
    }
    if (!ayatDari || !ayatSampai) {
      setError('Isi ayat awal dan ayat akhir.')
      return
    }
    const awal = Number(ayatDari)
    const akhir = Number(ayatSampai)
    const rangeError = validateSetoranRange(surahNo, awal, surahSampaiNo, akhir)
    if (rangeError) {
      setError(rangeError)
      return
    }

    setError(null)
    setBusy(true)
    try {
      const row = await createSetoran({
        data: {
          santri_id: selected.id,
          surah: surahNo,
          ayat_dari: awal,
          surah_sampai: surahSampaiNo,
          ayat_sampai: akhir,
        },
      })
      setSaved(row)
      setLangkah('sukses')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menyimpan setoran.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh bg-stone-50 text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/logo.svg" alt="" className="h-8 w-8 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-serif text-[15px] leading-tight font-semibold">
                PPTQ Asy-Syaikhoni
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-emerald-800 uppercase">
                Kiosk setoran
              </span>
            </span>
          </div>
          <span className="shrink-0 rounded-lg bg-stone-100 px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-stone-500 uppercase">
            Perangkat admin
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
        {langkah === 'pilih' ? (
          <section aria-labelledby="pilih-nama">
            <p className="text-[10.5px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Langkah 1 dari 2
            </p>
            <h1
              id="pilih-nama"
              className="mt-1.5 font-serif text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl"
            >
              Pilih namamu
            </h1>
            <p className="mt-2 max-w-[55ch] text-sm leading-relaxed text-stone-600">
              Cari nama, lalu isi surah dan ayat yang kamu setorkan.
            </p>

            <div className="mt-5">
              <SearchInput
                value={query}
                onChange={setQuery}
                label="Cari nama santri"
                placeholder="Tulis nama santri"
              />
            </div>

            {santri.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={<UserRound className="h-5 w-5" aria-hidden="true" />}
                  title="Belum ada santri aktif"
                  description="Tambahkan atau aktifkan santri di panel admin sebelum memakai kiosk."
                />
              </div>
            ) : filtered.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={<UserRound className="h-5 w-5" aria-hidden="true" />}
                  title="Nama tidak ditemukan"
                  description="Periksa ejaan atau hubungi pengurus kalau namamu belum terdaftar."
                />
              </div>
            ) : (
              <>
                <p className="mt-4 text-[11.5px] text-stone-500" aria-live="polite">
                  {filtered.length} dari {santri.length} santri aktif
                </p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {filtered.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void pilihSantri(item)}
                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-left shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-semibold text-stone-900">
                            {item.nama}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] text-stone-500">
                            {PROGRAM_LABEL[item.program]}
                            {item.tahunMasuk ? ` · angkatan ${item.tahunMasuk}` : ''}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        ) : null}

        {langkah === 'isi' && selected ? (
          <section aria-labelledby="isi-setoran">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-[12px] font-semibold text-stone-500 transition-colors hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
              Ganti santri
            </button>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-700 font-serif text-lg font-semibold text-white">
                {selected.nama.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-emerald-950">
                  {selected.nama}
                </span>
                <span className="block text-[11.5px] text-emerald-900/70">
                  {PROGRAM_LABEL[selected.program]}
                  {selected.tahunMasuk ? ` · angkatan ${selected.tahunMasuk}` : ''}
                </span>
              </span>
            </div>

            <div className="mt-3 rounded-xl border border-line bg-white px-4 py-3 text-[12px] text-stone-600">
              {memuat ? (
                'Memuat setoran sebelumnya…'
              ) : last ? (
                <>
                  Setoran sebelumnya:{' '}
                  <span className="font-semibold text-stone-900">
                    {formatSetoranRange(
                      last.surah,
                      last.ayatDari,
                      last.surahSampai,
                      last.ayatSampai,
                    )}
                  </span>
                </>
              ) : (
                'Belum ada setoran sebelumnya.'
              )}
            </div>

            <p className="mt-6 text-[10.5px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Langkah 2 dari 2
            </p>
            <h1
              id="isi-setoran"
              className="mt-1.5 font-serif text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl"
            >
              Setoran hari ini
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Awal sudah diisi dari setoran sebelumnya. Ubah kalau perlu, lalu tentukan ayat
              terakhir.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-5 space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6"
            >
              {catatan ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">
                  {catatan}
                </p>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-4">
                  <Field
                    label="Cari surah awal"
                    htmlFor="surah_q"
                    hint="Ketik nama atau nomor surah."
                  >
                    <Input
                      id="surah_q"
                      value={surahQuery}
                      onChange={(event) => setSurahQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter') return
                        event.preventDefault()
                        document.getElementById('surah')?.focus()
                      }}
                      autoComplete="off"
                      placeholder="Contoh: Al-Baqarah atau 2"
                      disabled={memuat}
                    />
                  </Field>

                  <Field
                    label="Dari surah"
                    htmlFor="surah"
                    hint={
                      surahDipilih
                        ? `${surahDipilih.nama} memiliki ${surahDipilih.ayat} ayat.`
                        : 'Pilih surah awal.'
                    }
                  >
                    <Select
                      id="surah"
                      value={surah}
                      options={opsiSurahAwal}
                      onChange={pilihSurahAwal}
                      placeholder={opsiSurahAwal.length ? 'Pilih surah' : 'Surah tidak ditemukan'}
                      aria-label="Dari surah"
                      disabled={memuat || opsiSurahAwal.length === 0}
                    />
                  </Field>

                  <Field label="Dari ayat" htmlFor="ayat_dari">
                    <Input
                      id="ayat_dari"
                      value={ayatDari}
                      onChange={(event) => ubahAyatDari(event.target.value)}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="1"
                      disabled={memuat}
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  <Field
                    label="Cari surah akhir"
                    htmlFor="surah_akhir_q"
                    hint="Cari bila setoran berpindah surah."
                  >
                    <Input
                      id="surah_akhir_q"
                      value={surahAkhirQuery}
                      onChange={(event) => setSurahAkhirQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter') return
                        event.preventDefault()
                        document.getElementById('surah_sampai')?.focus()
                      }}
                      autoComplete="off"
                      placeholder="Contoh: Ali Imran atau 3"
                      disabled={memuat}
                    />
                  </Field>

                  <Field
                    label="Sampai surah"
                    htmlFor="surah_sampai"
                    hint={
                      surahAkhirDipilih
                        ? `${surahAkhirDipilih.nama} memiliki ${surahAkhirDipilih.ayat} ayat.`
                        : 'Pilih surah akhir.'
                    }
                  >
                    <Select
                      id="surah_sampai"
                      value={surahSampai}
                      options={opsiSurahAkhir}
                      onChange={pilihSurahAkhir}
                      placeholder={
                        opsiSurahAkhir.length ? 'Pilih surah' : 'Surah tidak ditemukan'
                      }
                      aria-label="Sampai surah"
                      disabled={memuat || opsiSurahAkhir.length === 0}
                    />
                  </Field>

                  <Field label="Sampai ayat" htmlFor="ayat_sampai">
                    <Input
                      id="ayat_sampai"
                      value={ayatSampai}
                      onChange={(event) => ubahAyatSampai(event.target.value)}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="2"
                      disabled={memuat}
                    />
                  </Field>
                </div>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700"
                >
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" block disabled={busy || memuat}>
                {busy ? 'Menyimpan…' : 'Simpan setoran'}
              </Button>
            </form>
          </section>
        ) : null}

        {langkah === 'sukses' && saved ? (
          <section aria-labelledby="setoran-sukses" className="mx-auto max-w-xl py-6 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <h1
              id="setoran-sukses"
              className="mt-4 font-serif text-3xl font-semibold tracking-[-0.02em]"
            >
              Setoran tersimpan
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Catatan ini masuk ke daftar setoran. Tidak perlu mengulang.
            </p>

            <dl className="mt-6 space-y-3 rounded-2xl border border-line bg-white p-5 text-left text-sm shadow-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-stone-500">Santri</dt>
                <dd className="text-right font-semibold text-stone-900">{saved.santriNama}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-stone-500">Setoran</dt>
                <dd className="text-right font-semibold text-stone-900">
                  {formatSetoranRange(
                    saved.surah,
                    saved.ayatDari,
                    saved.surahSampai,
                    saved.ayatSampai,
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-stone-500">Waktu</dt>
                <dd className="text-right font-medium text-stone-700">
                  {formatDateTime(saved.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <Button size="lg" block onClick={reset}>
                Setoran berikutnya
              </Button>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  )
}
