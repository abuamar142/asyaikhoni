import { ImagePlus, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToast } from '@/components/providers'
import { FormSection } from '@/components/admin/kit'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import type { Amalan, Kategori } from '@/lib/types'
import { slugify } from '@/lib/utils'
import { saveAmalan } from '@/server/amalan'

type LyricDraft = { id?: string; arab: string; latin: string }

type FormState = {
  judul: string
  slug: string
  ringkasan: string
  kategori: string
  kategoriIds: string[]
  ikonUrl: string
  urutan: string
  aktif: boolean
  lyrics: LyricDraft[]
}

function initialState(amalan: Amalan | null): FormState {
  return {
    judul: amalan?.judul ?? '',
    slug: amalan?.slug ?? '',
    ringkasan: amalan?.ringkasan ?? '',
    kategori: amalan?.kategori ?? '',
    kategoriIds: amalan?.kategoriIds ?? [],
    ikonUrl: amalan?.ikonUrl ?? '',
    urutan: String(amalan?.urutan ?? 0),
    aktif: amalan?.aktif ?? true,
    lyrics:
      amalan?.lyrics.map((row) => ({
        ...(row.id ? { id: row.id } : {}),
        arab: row.arab,
        latin: row.latin ?? '',
      })) ?? [{ arab: '', latin: '' }],
  }
}

export function AmalanForm({
  amalan,
  categories,
  onDone,
  onCancel,
}: {
  amalan: Amalan | null
  categories: Kategori[]
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [values, setValues] = useState<FormState>(() => initialState(amalan))
  const [slugTouched, setSlugTouched] = useState(Boolean(amalan?.slug))
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeCount = useMemo(
    () => values.lyrics.filter((row) => row.arab.trim().length > 0).length,
    [values.lyrics],
  )

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleJudul(value: string) {
    setValues((prev) => ({
      ...prev,
      judul: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }))
  }

  function setLyric(index: number, patch: Partial<LyricDraft>) {
    setValues((prev) => ({
      ...prev,
      lyrics: prev.lyrics.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
    }))
  }

  function removeLyric(index: number) {
    setValues((prev) => ({
      ...prev,
      lyrics: prev.lyrics.length === 1 ? [{ arab: '', latin: '' }] : prev.lyrics.filter((_, i) => i !== index),
    }))
  }

  async function handleUpload(file: File) {
    setUploading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await fetch('/api/upload', { method: 'POST', body: form })
      const json = (await response.json()) as { url?: string; error?: string }
      if (!response.ok || !json.url) throw new Error(json.error ?? 'Upload gagal')
      set('ikonUrl', json.url)
      push('Ikon diunggah', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload gagal')
    } finally {
      setUploading(false)
    }
  }

  function toggleKategori(id: string) {
    setValues((prev) => {
      const active = prev.kategoriIds.includes(id)
      const kategoriIds = active
        ? prev.kategoriIds.filter((item) => item !== id)
        : [...prev.kategoriIds, id]
      const label =
        kategoriIds.length === 1
          ? categories.find((category) => category.id === kategoriIds[0])?.nama
          : undefined
      return { ...prev, kategoriIds, kategori: label ?? '' }
    })
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!values.judul.trim()) {
      setError('Judul amalan wajib diisi.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        judul: values.judul,
        slug: values.slug || undefined,
        ringkasan: values.ringkasan,
        kategori: values.kategori,
        kategoriIds: values.kategoriIds,
        ikonUrl: values.ikonUrl,
        urutan: Number(values.urutan) || 0,
        aktif: values.aktif,
        lyrics: values.lyrics.map((row) => ({
          ...(row.id ? { id: row.id } : {}),
          arab: row.arab,
          latin: row.latin.trim() ? row.latin : null,
        })),
      }

      if (amalan) {
        await saveAmalan({ data: { id: amalan.id, ...payload } })
        push('Amalan diperbarui', 'success')
      } else {
        await saveAmalan({ data: payload })
        push('Amalan dibuat', 'success')
      }
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormSection title="Informasi" description="Tampil di katalog publik.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Judul" htmlFor="judul">
            <Input
              id="judul"
              value={values.judul}
              onChange={(event) => handleJudul(event.target.value)}
              required
            />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Dipakai di URL /amalan/{slug}.">
            <Input
              id="slug"
              value={values.slug}
              onChange={(event) => {
                setSlugTouched(true)
                set('slug', event.target.value)
              }}
              placeholder="otomatis-dari-judul"
            />
          </Field>
        </div>

        <Field label="Ringkasan" htmlFor="ringkasan">
          <Textarea
            id="ringkasan"
            rows={2}
            value={values.ringkasan}
            onChange={(event) => set('ringkasan', event.target.value)}
          />
        </Field>
      </FormSection>

      <FormSection title="Klasifikasi" description="Urutan dan kategori.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Urutan" htmlFor="urutan" hint="Kecil tampil lebih dulu.">
            <Input
              id="urutan"
              type="number"
              min={0}
              value={values.urutan}
              onChange={(event) => set('urutan', event.target.value)}
            />
          </Field>
          <Field label="Status" htmlFor="aktif">
            <Select
              id="aktif"
              value={values.aktif ? 'true' : 'false'}
              onChange={(next) => set('aktif', next === 'true')}
              options={[
                { value: 'true', label: 'Tampil di situs' },
                { value: 'false', label: 'Draft / disembunyikan' },
              ]}
            />
          </Field>
          <Field label="Label kategori" htmlFor="kategori">
            <Input
              id="kategori"
              value={values.kategori}
              onChange={(event) => set('kategori', event.target.value)}
              placeholder="Sholawat"
            />
          </Field>
        </div>

        <Field label="Kategori">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => {
              const active = values.kategoriIds.includes(category.id)
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => toggleKategori(category.id)}
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-full border border-emerald-700 bg-emerald-700 px-3 py-1 text-xs font-medium text-white'
                      : 'rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-stone-600 hover:border-emerald-200'
                  }
                >
                  {category.nama}
                </button>
              )
            })}
            {categories.length === 0 ? (
              <p className="text-xs text-stone-500">Belum ada kategori. Buat di menu Kategori.</p>
            ) : null}
          </div>
        </Field>
      </FormSection>

      <div className="border-t border-line pt-5">
        <p className="text-xs font-semibold text-stone-700">Ikon</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {values.ikonUrl ? (
            <img
              src={values.ikonUrl}
              alt="Pratinjau ikon"
              className="h-14 w-14 rounded-lg border border-line bg-white object-cover"
            />
          ) : (
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-stone-300 text-stone-400">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-stone-700 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50 focus-within:ring-2 focus-within:ring-emerald-600/30">
            {uploading ? 'Mengunggah…' : 'Pilih gambar'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void handleUpload(file)
                event.target.value = ''
              }}
            />
          </label>
          {values.ikonUrl ? (
            <Button variant="ghost" size="sm" onClick={() => set('ikonUrl', '')}>
              Hapus ikon
            </Button>
          ) : null}
          <span className="text-[11px] text-stone-400">Maks 5 MB. PNG/JPEG/WebP/AVIF/SVG.</span>
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-stone-700">Lirik</p>
            <p className="text-[11px] text-stone-500">
              {activeCount} baris terisi. Pisahkan dua kolom dengan <code>•</code>.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => set('lyrics', [...values.lyrics, { arab: '', latin: '' }])}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Baris
          </Button>
        </div>

        <div className="mt-3 space-y-2">
          {values.lyrics.map((row, index) => (
            <div key={row.id ?? index} className="grid gap-2 rounded-lg border border-line bg-white p-2 sm:grid-cols-[1fr_1fr_auto]">
              <Textarea
                value={row.arab}
                onChange={(event) => setLyric(index, { arab: event.target.value })}
                placeholder="Baris Arab"
                dir="rtl"
                lang="ar"
                rows={2}
                aria-label={`Arab baris ${index + 1}`}
              />
              <Textarea
                value={row.latin}
                onChange={(event) => setLyric(index, { latin: event.target.value })}
                placeholder="Latin (opsional)"
                rows={2}
                aria-label={`Latin baris ${index + 1}`}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeLyric(index)}
                aria-label={`Hapus baris ${index + 1}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Batal
        </Button>
        <Button type="submit" disabled={busy || uploading}>
          {busy ? 'Menyimpan…' : amalan ? 'Simpan perubahan' : 'Buat amalan'}
        </Button>
      </div>
    </form>
  )
}