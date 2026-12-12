import { useState } from 'react'
import { Check, CheckCircle2, Copy, MessageCircle, RotateCcw } from 'lucide-react'

import { FormSection } from '@/components/admin/kit'
import { Button, DatePicker, Field, Input, Select, Textarea } from '@/components/ui'
import { pondok } from '@/data/pondok'
import type { Gender, Program } from '@/lib/types'
import { normalizePhone } from '@/lib/santri-validation'
import { submitPendaftaran } from '@/server/pendaftaran'

type FormState = {
  program: Program
  nama: string
  nik: string
  tempat_lahir: string
  tanggal_lahir: string
  jenis_kelamin: '' | Gender
  ayah_nama: string
  ayah_status: string
  ibu_nama: string
  ibu_status: string
  no_hp: string
  catatan: string
  /** Honeypot, harus tetap kosong. */
  website: string
}

const EMPTY: FormState = {
  program: 'pptq',
  nama: '',
  nik: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: '',
  ayah_nama: '',
  ayah_status: 'kepala_keluarga',
  ibu_nama: '',
  ibu_status: 'istri',
  no_hp: '',
  catatan: '',
  website: '',
}

type Result = { kode: string; nama: string }

export function DaftarForm() {
  const [values, setValues] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [copied, setCopied] = useState(false)

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {}
    if (!values.nama.trim()) next.nama = 'Wajib diisi.'
    if (!values.tempat_lahir.trim()) next.tempat_lahir = 'Wajib diisi.'
    if (!values.tanggal_lahir) next.tanggal_lahir = 'Wajib diisi.'
    if (!values.jenis_kelamin) next.jenis_kelamin = 'Pilih jenis kelamin.'
    if (!values.ayah_nama.trim()) next.ayah_nama = 'Wajib diisi.'
    if (!values.no_hp.trim()) {
      next.no_hp = 'Wajib diisi.'
    } else {
      try {
        normalizePhone(values.no_hp)
      } catch (err) {
        next.no_hp = err instanceof Error ? err.message : 'Nomor HP belum valid.'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!validate()) {
      setError('Periksa kembali isian yang ditandai.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = await submitPendaftaran({
        data: {
          program: values.program,
          nama: values.nama.trim(),
          nik: values.nik.trim() || undefined,
          tempat_lahir: values.tempat_lahir.trim(),
          tanggal_lahir: values.tanggal_lahir,
          jenis_kelamin: values.jenis_kelamin as Gender,
          ayah_nama: values.ayah_nama.trim(),
          ayah_status: values.ayah_status || undefined,
          ibu_nama: values.ibu_nama.trim() || undefined,
          ibu_status: values.ibu_status || undefined,
          no_hp: values.no_hp.trim(),
          catatan: values.catatan.trim() || undefined,
          website: values.website,
        },
      })
      setResult(response)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.'
      setError(message.replace(/^\w*Error:\s*/, ''))
    } finally {
      setBusy(false)
    }
  }

  async function copyKode() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.kode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (result) {
    const waText = encodeURIComponent(
      `Assalamualaikum, saya sudah mendaftarkan ${result.nama} lewat form pendaftaran dengan kode ${result.kode}. Mohon dibantu proses selanjutnya.`,
    )
    return (
      <div className="h-fit rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-serif text-2xl font-semibold tracking-[-0.02em] text-ink">
          Pendaftaran diterima
        </h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-stone-600">
          Simpan kode di bawah ini. Pengurus akan menghubungi nomor WhatsApp yang kamu isi untuk
          verifikasi dokumen dan jadwal wawancara.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
          <span className="font-mono text-lg font-semibold tracking-wide text-emerald-900">
            {result.kode}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void copyKode()} className="ml-auto">
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Tersalin' : 'Salin'}
          </Button>
        </div>

        <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">Nama</dt>
            <dd className="mt-0.5 font-medium text-stone-800">{result.nama}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
              Program
            </dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {values.program === 'pptq' ? 'PPTQ (mondok)' : 'TPQ (belajar)'}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
          <a
            href={`${pondok.social.whatsapp}${pondok.social.whatsapp.includes('?') ? '&' : '?'}text=${waText}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Chat pengurus
          </a>
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null)
              setValues(EMPTY)
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Daftar santri lain
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="h-fit rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7"
    >
      <FormSection title="Calon santri" description="Data pokok sesuai akta atau kartu keluarga.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Program" htmlFor="program">
            <Select
              id="program"
              value={values.program}
              onChange={(next) => set('program', next as Program)}
              options={[
                { value: 'pptq', label: 'PPTQ (mondok)' },
                { value: 'tpq', label: 'TPQ (belajar)' },
              ]}
            />
          </Field>
          <Field label="Jenis kelamin" htmlFor="jenis_kelamin" error={errors.jenis_kelamin}>
            <Select
              id="jenis_kelamin"
              value={values.jenis_kelamin}
              onChange={(next) => set('jenis_kelamin', next as FormState['jenis_kelamin'])}
              invalid={Boolean(errors.jenis_kelamin)}
              options={[
                { value: '', label: 'Pilih jenis kelamin' },
                { value: 'L', label: 'Laki-laki' },
                { value: 'P', label: 'Perempuan' },
              ]}
            />
          </Field>
        </div>

        <Field label="Nama lengkap" htmlFor="nama" error={errors.nama}>
          <Input
            id="nama"
            value={values.nama}
            onChange={(event) => set('nama', event.target.value)}
            invalid={Boolean(errors.nama)}
            autoComplete="name"
            placeholder="Sesuai akta kelahiran"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="NIK" htmlFor="nik" hint="16 digit. Boleh dikosongkan bila belum ada.">
            <Input
              id="nik"
              inputMode="numeric"
              value={values.nik}
              onChange={(event) => set('nik', event.target.value)}
              placeholder="3518xxxxxxxxxxxx"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tempat lahir" htmlFor="tempat_lahir" error={errors.tempat_lahir}>
              <Input
                id="tempat_lahir"
                value={values.tempat_lahir}
                onChange={(event) => set('tempat_lahir', event.target.value)}
                invalid={Boolean(errors.tempat_lahir)}
              />
            </Field>
            <Field label="Tanggal lahir" htmlFor="tanggal_lahir" error={errors.tanggal_lahir}>
              <DatePicker
                id="tanggal_lahir"
                value={values.tanggal_lahir}
                onChange={(next) => set('tanggal_lahir', next)}
                defaultMonth={`${new Date().getFullYear() - 15}-01-01`}
                invalid={Boolean(errors.tanggal_lahir)}
              />
            </Field>
          </div>
        </div>
      </FormSection>

      <FormSection title="Orang tua" description="Wali yang bisa dihubungi.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama ayah" htmlFor="ayah_nama" error={errors.ayah_nama}>
            <Input
              id="ayah_nama"
              value={values.ayah_nama}
              onChange={(event) => set('ayah_nama', event.target.value)}
              invalid={Boolean(errors.ayah_nama)}
            />
          </Field>
          <Field label="Status ayah" htmlFor="ayah_status">
            <Select
              id="ayah_status"
              value={values.ayah_status}
              onChange={(next) => set('ayah_status', next)}
              options={[
                { value: 'kepala_keluarga', label: 'Kepala keluarga' },
                { value: 'wafat', label: 'Wafat' },
                { value: '', label: 'Belum diisi' },
              ]}
            />
          </Field>
          <Field label="Nama ibu" htmlFor="ibu_nama">
            <Input
              id="ibu_nama"
              value={values.ibu_nama}
              onChange={(event) => set('ibu_nama', event.target.value)}
            />
          </Field>
          <Field label="Status ibu" htmlFor="ibu_status">
            <Select
              id="ibu_status"
              value={values.ibu_status}
              onChange={(next) => set('ibu_status', next)}
              options={[
                { value: 'istri', label: 'Istri' },
                { value: 'kepala_keluarga', label: 'Kepala keluarga' },
                { value: 'wafat', label: 'Wafat' },
                { value: '', label: 'Belum diisi' },
              ]}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Kontak" description="Nomor aktif WhatsApp untuk balasan pengurus.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="No. HP / WhatsApp" htmlFor="no_hp" error={errors.no_hp}>
            <Input
              id="no_hp"
              inputMode="tel"
              autoComplete="tel"
              value={values.no_hp}
              onChange={(event) => set('no_hp', event.target.value)}
              invalid={Boolean(errors.no_hp)}
              placeholder="0812-3456-7890"
            />
          </Field>
        </div>
        <Field label="Catatan untuk pengurus" htmlFor="catatan">
          <Textarea
            id="catatan"
            rows={3}
            value={values.catatan}
            onChange={(event) => set('catatan', event.target.value)}
            placeholder="Kebutuhan khusus, riwayat kesehatan, atau pertanyaan."
          />
        </Field>
      </FormSection>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => set('website', event.target.value)}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-relaxed text-stone-500">
          Data hanya dipakai untuk proses penerimaan santri dan tidak ditampilkan di halaman publik.
        </p>
        <Button type="submit" disabled={busy} className="sm:min-w-[150px]">
          {busy ? 'Mengirim…' : 'Kirim pendaftaran'}
        </Button>
      </div>
    </form>
  )
}
