import { useState } from 'react'

import { useToast } from '@/components/providers'
import { FormSection, Switch } from '@/components/admin/kit'
import { Button, DatePicker, Field, Input, Select, Textarea } from '@/components/ui'
import type { Gender, Program, Santri } from '@/lib/types'
import { createSantri, updateSantri } from '@/server/santri'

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
  tahun_masuk: string
  aktif: boolean
  sembunyikan_publik: boolean
  catatan: string
}

function initialState(santri: Santri | null): FormState {
  return {
    program: santri?.program ?? 'pptq',
    nama: santri?.nama ?? '',
    nik: santri?.nik ?? '',
    tempat_lahir: santri?.tempatLahir ?? '',
    tanggal_lahir: santri?.tanggalLahir ?? '',
    jenis_kelamin: santri?.jenisKelamin ?? '',
    ayah_nama: santri?.ayahNama ?? '',
    ayah_status: santri?.ayahStatus || 'kepala_keluarga',
    ibu_nama: santri?.ibuNama ?? '',
    ibu_status: santri?.ibuStatus || 'istri',
    no_hp: santri?.noHp ?? '',
    tahun_masuk: santri?.tahunMasuk != null ? String(santri.tahunMasuk) : '',
    aktif: santri?.aktif ?? true,
    sembunyikan_publik: santri?.sembunyikanPublik ?? false,
    catatan: santri?.catatan ?? '',
  }
}

export function SantriForm({
  santri,
  onDone,
  onCancel,
}: {
  santri: Santri | null
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [values, setValues] = useState<FormState>(() => initialState(santri))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!values.nama.trim()) {
      setError('Nama lengkap wajib diisi.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        program: values.program,
        nama: values.nama,
        nik: values.nik || undefined,
        tempat_lahir: values.tempat_lahir,
        tanggal_lahir: values.tanggal_lahir || undefined,
        jenis_kelamin: values.jenis_kelamin || null,
        ayah_nama: values.ayah_nama,
        ayah_status: values.ayah_status,
        ibu_nama: values.ibu_nama,
        ibu_status: values.ibu_status,
        no_hp: values.no_hp,
        tahun_masuk: values.tahun_masuk ? Number(values.tahun_masuk) : null,
        aktif: values.aktif,
        sembunyikan_publik: values.sembunyikan_publik,
        catatan: values.catatan,
      }

      if (santri) {
        await updateSantri({ data: { id: santri.id, ...payload } })
        push('Data santri diperbarui', 'success')
      } else {
        await createSantri({ data: payload })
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
          <Field label="Status" htmlFor="aktif">
            <Select
              id="aktif"
              value={values.aktif ? 'true' : 'false'}
              onChange={(next) => set('aktif', next === 'true')}
              options={[
                { value: 'true', label: 'Aktif' },
                { value: 'false', label: 'Tidak aktif / alumni' },
              ]}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" htmlFor="nama">
            <Input
              id="nama"
              value={values.nama}
              onChange={(event) => set('nama', event.target.value)}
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
          <Field label="Tempat lahir" htmlFor="tempat_lahir">
            <Input
              id="tempat_lahir"
              value={values.tempat_lahir}
              onChange={(event) => set('tempat_lahir', event.target.value)}
            />
          </Field>
          <Field label="Tanggal lahir" htmlFor="tanggal_lahir">
            <DatePicker
              id="tanggal_lahir"
              value={values.tanggal_lahir}
              onChange={(next) => set('tanggal_lahir', next)}
              defaultMonth={`${new Date().getFullYear() - 15}-01-01`}
            />
          </Field>
          <Field label="Jenis kelamin" htmlFor="jenis_kelamin">
            <Select
              id="jenis_kelamin"
              value={values.jenis_kelamin}
              onChange={(next) => set('jenis_kelamin', next as FormState['jenis_kelamin'])}
              options={[
                { value: '', label: 'Belum diisi' },
                { value: 'L', label: 'Laki-laki' },
                { value: 'P', label: 'Perempuan' },
              ]}
            />
          </Field>
        </div>

      </FormSection>

      <FormSection title="Orang tua" description="Wali dan statusnya.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama ayah" htmlFor="ayah_nama">
            <Input
              id="ayah_nama"
              value={values.ayah_nama}
              onChange={(event) => set('ayah_nama', event.target.value)}
            />
          </Field>
          <Field label="Status ayah" htmlFor="ayah_status">
            <Select
              id="ayah_status"
              value={values.ayah_status}
              onChange={(next) => set('ayah_status', next)}
              options={[
                { value: 'kepala_keluarga', label: 'Kepala keluarga' },
                { value: 'istri', label: 'Istri' },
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

      <FormSection title="Administrasi" description="Kontak dan masa belajar.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="No. HP" htmlFor="no_hp" hint="Ditampilkan sebagai 08xx-xxxx-xxxx.">
            <Input
              id="no_hp"
              inputMode="tel"
              value={values.no_hp}
              onChange={(event) => set('no_hp', event.target.value)}
              placeholder="0812-3456-7890"
            />
          </Field>
          <Field label="Mulai mondok / belajar" htmlFor="tahun_masuk">
            <Input
              id="tahun_masuk"
              type="number"
              min={1990}
              max={2100}
              value={values.tahun_masuk}
              onChange={(event) => set('tahun_masuk', event.target.value)}
              placeholder="2023"
            />
          </Field>
        </div>

        <Field label="Catatan" htmlFor="catatan">
          <Textarea
            id="catatan"
            rows={3}
            value={values.catatan}
            onChange={(event) => set('catatan', event.target.value)}
            placeholder="Data yang masih perlu dikonfirmasi, dsb."
          />
        </Field>
      </FormSection>

      <FormSection title="Publikasi" description="Atur tampilnya santri di daftar publik.">
        <Switch
          id="sembunyikan_publik"
          checked={values.sembunyikan_publik}
          onChange={(next) => set('sembunyikan_publik', next)}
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
          {busy ? 'Menyimpan…' : santri ? 'Simpan perubahan' : 'Tambah santri'}
        </Button>
      </div>
    </form>
  )
}