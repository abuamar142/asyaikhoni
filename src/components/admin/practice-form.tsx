import { ImagePlus, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToast } from '@/components/providers'
import { FormSection } from '@/components/admin/kit'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import type { Category, Practice } from '@/lib/types'
import { slugify } from '@/lib/utils'
import { savePractice } from '@/server/practice'

type LyricDraft = { id?: string; arab: string; latin: string }

type FormState = {
  title: string
  slug: string
  summary: string
  category: string
  categoryIds: string[]
  iconUrl: string
  sortOrder: string
  active: boolean
  lyrics: LyricDraft[]
}

function initialState(practice: Practice | null): FormState {
  return {
    title: practice?.title ?? '',
    slug: practice?.slug ?? '',
    summary: practice?.summary ?? '',
    category: practice?.category ?? '',
    categoryIds: practice?.categoryIds ?? [],
    iconUrl: practice?.iconUrl ?? '',
    sortOrder: String(practice?.sortOrder ?? 0),
    active: practice?.active ?? true,
    lyrics:
      practice?.lyrics.map((row) => ({
        ...(row.id ? { id: row.id } : {}),
        arab: row.arab,
        latin: row.latin ?? '',
      })) ?? [{ arab: '', latin: '' }],
  }
}

export function PracticeForm({
  practice,
  categories,
  onDone,
  onCancel,
}: {
  practice: Practice | null
  categories: Category[]
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [values, setValues] = useState<FormState>(() => initialState(practice))
  const [slugTouched, setSlugTouched] = useState(Boolean(practice?.slug))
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

  function handleTitle(value: string) {
    setValues((prev) => ({
      ...prev,
      title: value,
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
      set('iconUrl', json.url)
      push('Ikon diunggah', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload gagal')
    } finally {
      setUploading(false)
    }
  }

  function toggleCategory(id: string) {
    setValues((prev) => {
      const active = prev.categoryIds.includes(id)
      const categoryIds = active
        ? prev.categoryIds.filter((item) => item !== id)
        : [...prev.categoryIds, id]
      const label =
        categoryIds.length === 1
          ? categories.find((category) => category.id === categoryIds[0])?.name
          : undefined
      return { ...prev, categoryIds, category: label ?? '' }
    })
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!values.title.trim()) {
      setError('Judul amalan wajib diisi.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        title: values.title,
        slug: values.slug || undefined,
        summary: values.summary,
        category: values.category,
        categoryIds: values.categoryIds,
        iconUrl: values.iconUrl,
        sortOrder: Number(values.sortOrder) || 0,
        active: values.active,
        lyrics: values.lyrics.map((row) => ({
          ...(row.id ? { id: row.id } : {}),
          arab: row.arab,
          latin: row.latin.trim() ? row.latin : null,
        })),
      }

      if (practice) {
        await savePractice({ data: { id: practice.id, ...payload } })
        push('Amalan diperbarui', 'success')
      } else {
        await savePractice({ data: payload })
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
          <Field label="Judul" htmlFor="title">
            <Input
              id="title"
              value={values.title}
              onChange={(event) => handleTitle(event.target.value)}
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

        <Field label="Ringkasan" htmlFor="summary">
          <Textarea
            id="summary"
            rows={2}
            value={values.summary}
            onChange={(event) => set('summary', event.target.value)}
          />
        </Field>
      </FormSection>

      <FormSection title="Klasifikasi" description="Urutan dan kategori.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Urutan" htmlFor="sort_order" hint="Kecil tampil lebih dulu.">
            <Input
              id="sort_order"
              type="number"
              min={0}
              value={values.sortOrder}
              onChange={(event) => set('sortOrder', event.target.value)}
            />
          </Field>
          <Field label="Status" htmlFor="active">
            <Select
              id="active"
              value={values.active ? 'true' : 'false'}
              onChange={(next) => set('active', next === 'true')}
              options={[
                { value: 'true', label: 'Tampil di situs' },
                { value: 'false', label: 'Draft / disembunyikan' },
              ]}
            />
          </Field>
          <Field label="Label kategori" htmlFor="category">
            <Input
              id="category"
              value={values.category}
              onChange={(event) => set('category', event.target.value)}
              placeholder="Sholawat"
            />
          </Field>
        </div>

        <Field label="Kategori">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => {
              const active = values.categoryIds.includes(category.id)
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  aria-pressed={active}
                  className={
                    active
                      ? 'rounded-full border border-emerald-700 bg-emerald-700 px-3 py-1 text-xs font-medium text-white'
                      : 'rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-stone-600 hover:border-emerald-200'
                  }
                >
                  {category.name}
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
          {values.iconUrl ? (
            <img
              src={values.iconUrl}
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
          {values.iconUrl ? (
            <Button variant="ghost" size="sm" onClick={() => set('iconUrl', '')}>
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
          {busy ? 'Menyimpan…' : practice ? 'Simpan perubahan' : 'Buat amalan'}
        </Button>
      </div>
    </form>
  )
}
