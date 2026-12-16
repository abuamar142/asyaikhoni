import { createFileRoute, redirect } from '@tanstack/react-router'
import { CheckCircle2, ChevronRight, UserRound } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'

import { Button, EmptyState, Field, Input, SearchInput, Select } from '@/components/ui'
import {
  JUZ,
  SURAH,
  findSurah,
  formatSubmissionRange,
  juzFor,
  nextVerse,
  suggestSubmission,
  validateSubmissionRange,
} from '@/lib/quran'
import type { KioskStudent, LastSubmission, Submission } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { getSession } from '@/server/auth-fns'
import { createSubmission, getLastSubmission, listKioskStudents } from '@/server/submission'

const PROGRAM_LABEL: Record<KioskStudent['program'], string> = {
  pptq: 'PPTQ',
  tpq: 'TPQ',
}

const SURAH_OPTIONS = SURAH.map((surah) => ({
  value: String(surah.no),
  label: `${surah.no}. ${surah.name}`,
}))

const JUZ_OPTIONS = JUZ.map((juz) => ({ value: String(juz.no), label: `Juz ${juz.no}` }))

type Step = 'select' | 'fill' | 'success'

export const Route = createFileRoute('/kiosk/setoran')({
  beforeLoad: async ({ location }) => {
    const session = await getSession()
    if (!session?.isAdmin) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  loader: async () => ({ students: await listKioskStudents() }),
  head: () => ({
    meta: [
      { title: 'Kiosk Setoran · PPTQ Asy-Syaikhoni' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: KioskSubmissionPage,
})

function KioskSubmissionPage() {
  const { students } = Route.useLoaderData()
  const [step, setStep] = useState<Step>('select')
  const [selected, setSelected] = useState<KioskStudent | null>(null)
  const [query, setQuery] = useState('')
  const [surah, setSurah] = useState('')
  const [surahTo, setSurahTo] = useState('')
  const [verseFrom, setVerseFrom] = useState('')
  const [verseTo, setVerseTo] = useState('')
  const [last, setLast] = useState<LastSubmission | null>(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<Submission | null>(null)
  const requestRef = useRef(0)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return students
    return students.filter((item) => item.name.toLowerCase().includes(term))
  }, [query, students])

  const surahNo = Number(surah)
  const surahToNo = Number(surahTo)
  const selectedSurah = surahNo ? findSurah(surahNo) : undefined
  const selectedSurahTo = surahToNo ? findSurah(surahToNo) : undefined
  const selectedJuz = surahNo && verseFrom ? juzFor(surahNo, Number(verseFrom)) : undefined
  const juzStart = selectedJuz ? findSurah(selectedJuz.surah) : undefined
  const juzHint = selectedJuz && juzStart
    ? `Juz ${selectedJuz.no} dimulai dari ${juzStart.name} ${selectedJuz.verse}.`
    : 'Opsional. Lompat ke awal juz.'
  const savedJuz = saved ? juzFor(saved.surah, saved.verseFrom) : undefined
  const surahToOptions = useMemo(
    () => (surahNo ? SURAH_OPTIONS.filter((option) => Number(option.value) >= surahNo) : SURAH_OPTIONS),
    [surahNo],
  )

  async function selectStudent(item: KioskStudent) {
    const request = requestRef.current + 1
    requestRef.current = request
    setSelected(item)
    setStep('fill')
    setSurah('')
    setSurahTo('')
    setVerseFrom('')
    setVerseTo('')
    setLast(null)
    setNotice(null)
    setError(null)
    setSaved(null)
    setLoading(true)

    try {
      const previous = await getLastSubmission({ data: { studentId: item.id } })
      if (requestRef.current !== request) return
      setLast(previous)

      const suggestion = suggestSubmission(
        previous ? { surah: previous.surahTo, verse: previous.verseTo } : null,
      )
      if (suggestion) {
        setSurah(String(suggestion.surah))
        setSurahTo(String(suggestion.surahTo))
        setVerseFrom(String(suggestion.verseFrom))
        setVerseTo(String(suggestion.verseTo))
      } else {
        setNotice('Setoran sebelumnya sudah sampai An-Nas 6. Pilih surah dan ayat manual.')
      }
    } catch (cause) {
      if (requestRef.current === request) {
        setError(cause instanceof Error ? cause.message : 'Gagal memuat setoran sebelumnya.')
      }
    } finally {
      if (requestRef.current === request) setLoading(false)
    }
  }

  function reset() {
    requestRef.current += 1
    setStep('select')
    setSelected(null)
    setQuery('')
    setSurah('')
    setSurahTo('')
    setVerseFrom('')
    setVerseTo('')
    setLast(null)
    setLoading(false)
    setNotice(null)
    setError(null)
    setSaved(null)
  }

  function selectStartSurah(next: string) {
    if (next === surah) return
    setSurah(next)
    setError(null)
    setNotice(null)
    const newSurah = findSurah(Number(next))
    if (!newSurah) return
    setVerseFrom('1')
    const endNo = Number(surahTo)
    if (!surahTo || endNo < Number(next)) {
      setSurahTo(next)
      setVerseTo(String(Math.min(newSurah.verses, 2)))
    } else if (endNo === Number(next) && Number(verseTo) < 1) {
      setVerseTo('1')
    }
  }

  function selectEndSurah(next: string) {
    if (next === surahTo) return
    if (Number(next) < Number(surah)) {
      setError('Surah akhir tidak boleh sebelum surah awal.')
      return
    }
    setSurahTo(next)
    setError(null)
    setNotice(null)
    if (next === surah) {
      const startVerse = Number(verseFrom) || 1
      const startSurah = findSurah(Number(surah))
      setVerseTo(String(Math.min(startSurah?.verses ?? startVerse, startVerse + 1)))
    } else {
      setVerseTo('1')
    }
  }

  function selectJuz(next: string) {
    const juz = JUZ.find((item) => String(item.no) === next)
    if (!juz) return
    setSurah(String(juz.surah))
    setVerseFrom(String(juz.verse))
    const nextPoint = nextVerse(juz.surah, juz.verse)
    if (nextPoint) {
      setSurahTo(String(nextPoint.surah))
      setVerseTo(String(nextPoint.verse))
    } else {
      setSurahTo(String(juz.surah))
      setVerseTo(String(juz.verse))
    }
    setError(null)
    setNotice(null)
  }

  function changeVerseFrom(next: string) {
    const clean = next.replace(/\D/g, '').slice(0, 3)
    setVerseFrom(clean)
    setError(null)
    const startSurah = findSurah(Number(surah))
    const verse = Number(clean)
    if (
      startSurah &&
      verse >= 1 &&
      verse <= startSurah.verses &&
      surahTo === surah &&
      Number(verseTo) < verse
    ) {
      setVerseTo(String(Math.min(startSurah.verses, verse + 1)))
    }
  }

  function changeVerseTo(next: string) {
    setVerseTo(next.replace(/\D/g, '').slice(0, 3))
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    if (!surah || !surahTo) {
      setError('Pilih surah awal dan surah akhir.')
      return
    }
    if (!verseFrom || !verseTo) {
      setError('Isi ayat awal dan ayat akhir.')
      return
    }
    const first = Number(verseFrom)
    const last = Number(verseTo)
    const rangeError = validateSubmissionRange(surahNo, first, surahToNo, last)
    if (rangeError) {
      setError(rangeError)
      return
    }

    setError(null)
    setBusy(true)
    try {
      const row = await createSubmission({
        data: {
          studentId: selected.id,
          surah: surahNo,
          verseFrom: first,
          surahTo: surahToNo,
          verseTo: last,
        },
      })
      setSaved(row)
      setStep('success')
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
            <img
              src="/logo-mark.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 object-contain"
            />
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
        {step === 'select' ? (
          <section aria-labelledby="select-name">
            <p className="text-[10.5px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Langkah 1 dari 2
            </p>
            <h1
              id="select-name"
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

            {students.length === 0 ? (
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
                  {filtered.length} dari {students.length} santri aktif
                </p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {filtered.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void selectStudent(item)}
                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-left shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-semibold text-stone-900">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] text-stone-500">
                            {PROGRAM_LABEL[item.program]}
                            {item.entryYear ? ` · angkatan ${item.entryYear}` : ''}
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

        {step === 'fill' && selected ? (
          <section aria-labelledby="fill-submission">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-[12px] font-semibold text-stone-500 transition-colors hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:outline-none"
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
              Ganti santri
            </button>

            <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/60">
              <div className="flex items-center gap-3 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-700 font-serif text-lg font-semibold text-white">
                  {selected.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-emerald-950">
                    {selected.name}
                  </span>
                  <span className="block text-[11.5px] text-emerald-900/70">
                    {PROGRAM_LABEL[selected.program]}
                    {selected.entryYear ? ` · angkatan ${selected.entryYear}` : ''}
                  </span>
                </span>
              </div>
              <div className="border-t border-emerald-200/70 bg-white/70 px-4 py-2.5 text-[12px] leading-relaxed text-stone-600">
                {loading ? (
                  'Memuat setoran sebelumnya…'
                ) : last ? (
                  <>
                    Setoran sebelumnya:{' '}
                    <span className="font-semibold text-stone-900">
                      {formatSubmissionRange(
                        last.surah,
                        last.verseFrom,
                        last.surahTo,
                        last.verseTo,
                      )}
                    </span>
                  </>
                ) : (
                  'Belum ada setoran sebelumnya. Awal dimulai dari Al-Fatihah 1.'
                )}
              </div>
            </div>

            <p className="mt-6 text-[10.5px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Langkah 2 dari 2
            </p>
            <h1
              id="fill-submission"
              className="mt-1.5 font-serif text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-3xl"
            >
              Setoran hari ini
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-stone-600 sm:text-sm">
              Awal sudah terisi otomatis. Ubah kalau perlu, lalu tentukan ayat terakhir.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6"
            >
              {notice ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">
                  {notice}
                </p>
              ) : null}

              <div className="max-w-xs">
                <Field label="Juz" htmlFor="juz" hint={juzHint}>
                  <Select
                    id="juz"
                    value={selectedJuz ? String(selectedJuz.no) : ''}
                    options={JUZ_OPTIONS}
                    onChange={selectJuz}
                    placeholder="Pilih juz"
                    aria-label="Juz"
                    disabled={loading}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-start gap-3">
                  <Field
                    label="Dari surah"
                    htmlFor="surah"
                    hint={selectedSurah ? `${selectedSurah.verses} ayat.` : 'Pilih surah awal.'}
                  >
                    <Select
                      id="surah"
                      value={surah}
                      options={SURAH_OPTIONS}
                      onChange={selectStartSurah}
                      placeholder="Pilih surah"
                      aria-label="Dari surah"
                      disabled={loading}
                    />
                  </Field>

                  <Field label="Dari ayat" htmlFor="verse_from">
                    <Input
                      id="verse_from"
                      value={verseFrom}
                      onChange={(event) => changeVerseFrom(event.target.value)}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="1"
                      className="text-center tabular-nums"
                      disabled={loading}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-start gap-3">
                  <Field
                    label="Sampai surah"
                    htmlFor="surah_to"
                    hint={
                      selectedSurahTo ? `${selectedSurahTo.verses} ayat.` : 'Pilih surah akhir.'
                    }
                  >
                    <Select
                      id="surah_to"
                      value={surahTo}
                      options={surahToOptions}
                      onChange={selectEndSurah}
                      placeholder="Pilih surah"
                      aria-label="Sampai surah"
                      disabled={loading || !surah}
                    />
                  </Field>

                  <Field label="Sampai ayat" htmlFor="verse_to">
                    <Input
                      id="verse_to"
                      value={verseTo}
                      onChange={(event) => changeVerseTo(event.target.value)}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="2"
                      className="text-center tabular-nums"
                      disabled={loading}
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

              <Button type="submit" size="lg" block disabled={busy || loading}>
                {busy ? 'Menyimpan…' : 'Simpan setoran'}
              </Button>
            </form>
          </section>
        ) : null}

        {step === 'success' && saved ? (
          <section aria-labelledby="submission-success" className="mx-auto max-w-xl py-6 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <h1
              id="submission-success"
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
                <dd className="text-right font-semibold text-stone-900">{saved.studentName}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-stone-500">Setoran</dt>
                <dd className="text-right font-semibold text-stone-900">
                  {formatSubmissionRange(
                    saved.surah,
                    saved.verseFrom,
                    saved.surahTo,
                    saved.verseTo,
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-stone-500">Juz</dt>
                <dd className="text-right font-medium text-stone-700">
                  {savedJuz ? `Juz ${savedJuz.no}` : '-'}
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
