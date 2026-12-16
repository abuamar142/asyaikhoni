import { useState } from 'react'

import { useToast } from '@/components/providers'
import { FormSection, Switch } from '@/components/admin/kit'
import { Button, DatePicker, Field, Input, Select, Textarea } from '@/components/ui'
import type { Gender, Program, Student } from '@/lib/types'
import { createStudent, updateStudent } from '@/server/student'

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
  entryYear: string
  active: boolean
  hideFromPublic: boolean
  notes: string
}

function initialState(student: Student | null): FormState {
  return {
    program: student?.program ?? 'pptq',
    name: student?.name ?? '',
    nik: student?.nik ?? '',
    birthPlace: student?.birthPlace ?? '',
    birthDate: student?.birthDate ?? '',
    gender: student?.gender ?? '',
    fatherName: student?.fatherName ?? '',
    fatherStatus: student?.fatherStatus || 'kepala_keluarga',
    motherName: student?.motherName ?? '',
    motherStatus: student?.motherStatus || 'istri',
    phone: student?.phone ?? '',
    entryYear: student?.entryYear != null ? String(student.entryYear) : '',
    active: student?.active ?? true,
    hideFromPublic: student?.hideFromPublic ?? false,
    notes: student?.notes ?? '',
  }
}

export function StudentForm({
  student,
  onDone,
  onCancel,
}: {
  student: Student | null
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [values, setValues] = useState<FormState>(() => initialState(student))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!values.name.trim()) {
      setError('Nama lengkap wajib diisi.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        program: values.program,
        name: values.name,
        nik: values.nik || undefined,
        birthPlace: values.birthPlace,
        birthDate: values.birthDate || undefined,
        gender: values.gender || null,
        fatherName: values.fatherName,
        fatherStatus: values.fatherStatus,
        motherName: values.motherName,
        motherStatus: values.motherStatus,
        phone: values.phone,
        entryYear: values.entryYear ? Number(values.entryYear) : null,
        active: values.active,
        hideFromPublic: values.hideFromPublic,
        notes: values.notes,
      }

      if (student) {
        await updateStudent({ data: { id: student.id, ...payload } })
        push('Data santri diperbarui', 'success')
      } else {
        await createStudent({ data: payload })
        push('Santri ditambahkan', 'success')
      }
      onDone()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menyimpan'
      setError(message.replace(/^Error:\s*/, ''))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormSection title="Identitas" description="Data pokok santri.">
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
          <Field label="Status" htmlFor="active">
            <Select
              id="active"
              value={values.active ? 'true' : 'false'}
              onChange={(next) => set('active', next === 'true')}
              options={[
                { value: 'true', label: 'Aktif' },
                { value: 'false', label: 'Tidak aktif / alumni' },
              ]}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" htmlFor="name">
            <Input
              id="name"
              value={values.name}
              onChange={(event) => set('name', event.target.value)}
              required
            />
          </Field>
          <Field label="NIK" htmlFor="nik" hint="16 digit. Boleh dikosongkan bila belum ada.">
            <Input
              id="nik"
              inputMode="numeric"
              value={values.nik}
              onChange={(event) => set('nik', event.target.value)}
              placeholder="3518xxxxxxxxxxxx"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tempat lahir" htmlFor="birth_place">
            <Input
              id="birth_place"
              value={values.birthPlace}
              onChange={(event) => set('birthPlace', event.target.value)}
            />
          </Field>
          <Field label="Tanggal lahir" htmlFor="birth_date">
            <DatePicker
              id="birth_date"
              value={values.birthDate}
              onChange={(next) => set('birthDate', next)}
              defaultMonth={`${new Date().getFullYear() - 15}-01-01`}
            />
          </Field>
          <Field label="Jenis kelamin" htmlFor="gender">
            <Select
              id="gender"
              value={values.gender}
              onChange={(next) => set('gender', next as FormState['gender'])}
              options={[
                { value: '', label: 'Belum diisi' },
                { value: 'M', label: 'Laki-laki' },
                { value: 'F', label: 'Perempuan' },
              ]}
            />
          </Field>
        </div>

      </FormSection>

      <FormSection title="Orang tua" description="Wali dan statusnya.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama ayah" htmlFor="father_name">
            <Input
              id="father_name"
              value={values.fatherName}
              onChange={(event) => set('fatherName', event.target.value)}
            />
          </Field>
          <Field label="Status ayah" htmlFor="father_status">
            <Select
              id="father_status"
              value={values.fatherStatus}
              onChange={(next) => set('fatherStatus', next)}
              options={[
                { value: 'kepala_keluarga', label: 'Kepala keluarga' },
                { value: 'istri', label: 'Istri' },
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

      <FormSection title="Administrasi" description="Kontak dan masa belajar.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="No. HP" htmlFor="phone" hint="Ditampilkan sebagai 08xx-xxxx-xxxx.">
            <Input
              id="phone"
              inputMode="tel"
              value={values.phone}
              onChange={(event) => set('phone', event.target.value)}
              placeholder="0812-3456-7890"
            />
          </Field>
          <Field label="Mulai mondok / belajar" htmlFor="entry_year">
            <Input
              id="entry_year"
              type="number"
              min={1990}
              max={2100}
              value={values.entryYear}
              onChange={(event) => set('entryYear', event.target.value)}
              placeholder="2023"
            />
          </Field>
        </div>

        <Field label="Catatan" htmlFor="notes">
          <Textarea
            id="notes"
            rows={3}
            value={values.notes}
            onChange={(event) => set('notes', event.target.value)}
            placeholder="Data yang masih perlu dikonfirmasi, dsb."
          />
        </Field>
      </FormSection>

      <FormSection title="Publikasi" description="Atur tampilnya santri di daftar publik.">
        <Switch
          id="hide_from_public"
          checked={values.hideFromPublic}
          onChange={(next) => set('hideFromPublic', next)}
          label="Sembunyikan dari daftar publik"
          description="Aktifkan bila nama santri ini tidak boleh muncul di halaman daftar santri publik. Data di panel admin tidak berubah."
        />
      </FormSection>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Batal
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Menyimpan…' : student ? 'Simpan perubahan' : 'Tambah santri'}
        </Button>
      </div>
    </form>
  )
}
