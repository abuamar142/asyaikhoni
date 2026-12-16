import { useState } from 'react'
import { Check, CheckCircle2, Copy, MessageCircle, RotateCcw } from 'lucide-react'

import { FormSection } from '@/components/admin/kit'
import { Button, DatePicker, Field, Input, Select, Textarea } from '@/components/ui'
import { profile } from '@/data/profile'
import type { Gender, Program } from '@/lib/types'
import { normalizePhone } from '@/lib/student-validation'
import { submitRegistration } from '@/server/registration'

type FormState = {
  program: Program
  name: string
  nik: string
  birthPlace: string
  birthDate: string
  gender: '' | Gender
  fatherName: string
  fatherStatus: string
  motherName: string
  motherStatus: string
  phone: string
  notes: string
  /** Honeypot, harus tetap kosong. */
  website: string
}

const EMPTY: FormState = {
  program: 'pptq',
  name: '',
  nik: '',
  birthPlace: '',
  birthDate: '',
  gender: '',
  fatherName: '',
  fatherStatus: 'kepala_keluarga',
  motherName: '',
  motherStatus: 'istri',
  phone: '',
  notes: '',
  website: '',
}

type Result = { code: string; name: string }

export function RegistrationForm() {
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
    if (!values.name.trim()) next.name = 'Wajib diisi.'
    if (!values.birthPlace.trim()) next.birthPlace = 'Wajib diisi.'
    if (!values.birthDate) next.birthDate = 'Wajib diisi.'
    if (!values.gender) next.gender = 'Pilih jenis kelamin.'
    if (!values.fatherName.trim()) next.fatherName = 'Wajib diisi.'
    if (!values.phone.trim()) {
      next.phone = 'Wajib diisi.'
    } else {
      try {
        normalizePhone(values.phone)
      } catch (err) {
        next.phone = err instanceof Error ? err.message : 'Nomor HP belum valid.'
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
      const response = await submitRegistration({
        data: {
          program: values.program,
          name: values.name.trim(),
          nik: values.nik.trim() || undefined,
          birthPlace: values.birthPlace.trim(),
          birthDate: values.birthDate,
          gender: values.gender as Gender,
          fatherName: values.fatherName.trim(),
          fatherStatus: values.fatherStatus || undefined,
          motherName: values.motherName.trim() || undefined,
          motherStatus: values.motherStatus || undefined,
          phone: values.phone.trim(),
          notes: values.notes.trim() || undefined,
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

  async function copyCode() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (result) {
    const waText = encodeURIComponent(
      `Assalamualaikum, saya sudah mendaftarkan ${result.name} lewat form pendaftaran dengan kode ${result.code}. Mohon dibantu proses selanjutnya.`,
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
            {result.code}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void copyCode()} className="ml-auto">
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
            <dd className="mt-0.5 font-medium text-stone-800">{result.name}</dd>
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
            href={`${profile.social.whatsapp}${profile.social.whatsapp.includes('?') ? '&' : '?'}text=${waText}`}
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
          <Field label="Jenis kelamin" htmlFor="gender" error={errors.gender}>
            <Select
              id="gender"
              value={values.gender}
              onChange={(next) => set('gender', next as FormState['gender'])}
              invalid={Boolean(errors.gender)}
              options={[
                { value: '', label: 'Pilih jenis kelamin' },
                { value: 'M', label: 'Laki-laki' },
                { value: 'F', label: 'Perempuan' },
              ]}
            />
          </Field>
        </div>

        <Field label="Nama lengkap" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={values.name}
            onChange={(event) => set('name', event.target.value)}
            invalid={Boolean(errors.name)}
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
            <Field label="Tempat lahir" htmlFor="birth_place" error={errors.birthPlace}>
              <Input
                id="birth_place"
                value={values.birthPlace}
                onChange={(event) => set('birthPlace', event.target.value)}
                invalid={Boolean(errors.birthPlace)}
              />
            </Field>
            <Field label="Tanggal lahir" htmlFor="birth_date" error={errors.birthDate}>
              <DatePicker
                id="birth_date"
                value={values.birthDate}
                onChange={(next) => set('birthDate', next)}
                defaultMonth={`${new Date().getFullYear() - 15}-01-01`}
                invalid={Boolean(errors.birthDate)}
              />
            </Field>
          </div>
        </div>
      </FormSection>

      <FormSection title="Orang tua" description="Wali yang bisa dihubungi.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama ayah" htmlFor="father_name" error={errors.fatherName}>
            <Input
              id="father_name"
              value={values.fatherName}
              onChange={(event) => set('fatherName', event.target.value)}
              invalid={Boolean(errors.fatherName)}
            />
          </Field>
          <Field label="Status ayah" htmlFor="father_status">
            <Select
              id="father_status"
              value={values.fatherStatus}
              onChange={(next) => set('fatherStatus', next)}
              options={[
                { value: 'kepala_keluarga', label: 'Kepala keluarga' },
                { value: 'wafat', label: 'Wafat' },
                { value: '', label: 'Belum diisi' },
              ]}
            />
          </Field>
          <Field label="Nama ibu" htmlFor="mother_name">
            <Input
              id="mother_name"
              value={values.motherName}
              onChange={(event) => set('motherName', event.target.value)}
            />
          </Field>
          <Field label="Status ibu" htmlFor="mother_status">
            <Select
              id="mother_status"
              value={values.motherStatus}
              onChange={(next) => set('motherStatus', next)}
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
          <Field label="No. HP / WhatsApp" htmlFor="phone" error={errors.phone}>
            <Input
              id="phone"
              inputMode="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(event) => set('phone', event.target.value)}
              invalid={Boolean(errors.phone)}
              placeholder="0812-3456-7890"
            />
          </Field>
        </div>
        <Field label="Catatan untuk pengurus" htmlFor="notes">
          <Textarea
            id="notes"
            rows={3}
            value={values.notes}
            onChange={(event) => set('notes', event.target.value)}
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
