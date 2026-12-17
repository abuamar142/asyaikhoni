import { createFileRoute, useRouter } from '@tanstack/react-router'
import { ChevronDown, ChevronUp, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { FormSection, PageHeader, Panel, RowAction, Switch } from '@/components/admin/kit'
import { useToast } from '@/components/providers'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
} from '@/components/ui'
import { GALLERY_CATEGORIES, GALLERY_CATEGORY_LABELS, fallbackGallery } from '@/lib/gallery'
import type { GalleryCategory, GalleryPhoto, GalleryVariant } from '@/lib/types'
import {
  deleteGallery,
  discardGalleryUpload,
  listAdminGalleries,
  moveGallery,
  saveGallery,
} from '@/server/gallery'

export const Route = createFileRoute('/admin/galeri')({
  loader: async () => listAdminGalleries(),
  component: GalleryAdminPage,
})

const CATEGORY_OPTIONS = GALLERY_CATEGORIES.map((value) => ({
  value,
  label: GALLERY_CATEGORY_LABELS[value],
}))

type GalleryImagePayload = {
  width: number
  height: number
  variants: GalleryVariant[]
}

async function uploadGalleryImage(file: File): Promise<GalleryImagePayload> {
  const body = new FormData()
  body.append('file', file)
  const response = await fetch('/api/upload-gallery', { method: 'POST', body })
  const json = (await response.json().catch(() => null)) as
    | { error?: string; width?: number; height?: number; variants?: GalleryVariant[] }
    | null
  if (!response.ok) throw new Error(json?.error || 'Gagal mengunggah foto.')
  if (!json?.width || !json.height || !json.variants) {
    throw new Error('Respon unggah tidak valid.')
  }
  return { width: json.width, height: json.height, variants: json.variants }
}

function GalleryAdminPage() {
  const photos = Route.useLoaderData()
  const router = useRouter()
  const { push } = useToast()
  const [editing, setEditing] = useState<GalleryPhoto | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<GalleryPhoto | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [moving, setMoving] = useState<string | null>(null)

  const nextSortOrder = photos.reduce((max, photo) => Math.max(max, photo.sortOrder), 0) + 1

  async function handleMove(photo: GalleryPhoto, direction: 'up' | 'down') {
    setMoving(photo.id)
    try {
      await moveGallery({ data: { id: photo.id, direction } })
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal mengubah urutan', 'error')
    } finally {
      setMoving(null)
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteGallery({ data: { id: pendingDelete.id } })
      push('Foto dihapus', 'success')
      setPendingDelete(null)
      await router.invalidate()
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menghapus foto', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Galeri"
        description={`${photos.length} foto. Urutan menentukan tampilan di halaman /galeri; foto bertanda Beranda ikut tampil di teaser beranda.`}
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Foto baru
          </Button>
        }
      />

      {photos.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada foto"
          description="Unggah foto kegiatan, gedung, atau fasilitas pondok untuk ditampilkan di galeri publik."
          action={<Button onClick={() => setEditing(null)}>Tambah foto</Button>}
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Daftar foto galeri, {photos.length} baris.</caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Foto
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold sm:table-cell">
                    Kategori
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">
                    Urutan
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Tampil
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {photos.map((photo) => {
                  const thumb = fallbackGallery(photo)?.webp
                  return (
                    <tr key={photo.id} className="transition-colors hover:bg-admin-head/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt=""
                              width={80}
                              height={56}
                              className="h-14 w-20 shrink-0 rounded-lg border border-line bg-stone-100 object-cover"
                            />
                          ) : (
                            <span className="grid h-14 w-20 shrink-0 place-items-center rounded-lg border border-line bg-stone-100 text-stone-400">
                              <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-stone-800">{photo.caption}</p>
                            <p className="mt-0.5 max-w-[42ch] truncate text-[11px] text-stone-500">
                              {photo.alt || 'Tanpa teks alternatif'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-stone-600 sm:table-cell">
                        {GALLERY_CATEGORY_LABELS[photo.category]}
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-stone-500 md:table-cell">
                        {photo.sortOrder}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {photo.visible ? (
                            <Badge tone="success">Galeri</Badge>
                          ) : (
                            <Badge>Disembunyikan</Badge>
                          )}
                          {photo.showOnHome ? <Badge tone="warning">Beranda</Badge> : null}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-0.5">
                          <RowAction
                            label={`Naikkan ${photo.caption}`}
                            onClick={() => void handleMove(photo, 'up')}
                          >
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction
                            label={`Turunkan ${photo.caption}`}
                            onClick={() => void handleMove(photo, 'down')}
                          >
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction label={`Edit ${photo.caption}`} onClick={() => setEditing(photo)}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction
                            label={`Hapus ${photo.caption}`}
                            tone="danger"
                            onClick={() => setPendingDelete(photo)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {moving ? (
            <p className="border-t border-line px-4 py-2 text-[11px] text-stone-500" aria-live="polite">
              Mengubah urutan…
            </p>
          ) : null}
        </Panel>
      )}

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? `Edit ${editing.caption}` : 'Foto baru'}
        wide
      >
        {editing !== undefined ? (
          <GalleryForm
            key={editing?.id ?? `new-${nextSortOrder}`}
            photo={editing}
            defaultSortOrder={nextSortOrder}
            onDone={() => {
              setEditing(undefined)
              void router.invalidate()
            }}
            onCancel={() => setEditing(undefined)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete ? `Hapus ${pendingDelete.caption}?` : 'Hapus foto?'}
        description="Foto akan dihapus dari galeri publik dan berkas unggahannya dibersihkan. Tindakan ini tidak bisa dibatalkan."
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}

function GalleryForm({
  photo,
  defaultSortOrder,
  onDone,
  onCancel,
}: {
  photo: GalleryPhoto | null
  defaultSortOrder: number
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [caption, setCaption] = useState(photo?.caption ?? '')
  const [category, setCategory] = useState<GalleryCategory>(photo?.category ?? 'Activity')
  const [alt, setAlt] = useState(photo?.alt ?? '')
  const [sortOrder, setSortOrder] = useState(String(photo?.sortOrder ?? defaultSortOrder))
  const [visible, setVisible] = useState(photo?.visible ?? true)
  const [showOnHome, setShowOnHome] = useState(photo?.showOnHome ?? false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pendingVariants = useRef<GalleryVariant[] | null>(null)

  function discardPending() {
    const variants = pendingVariants.current
    if (!variants) return
    pendingVariants.current = null
    void discardGalleryUpload({ data: { variants } }).catch(() => undefined)
  }

  // Form ditutup tanpa simpan (Batal, Escape, klik luar): buang unggahan yatim.
  useEffect(() => discardPending, [])

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const previewSource = preview ?? (photo ? (fallbackGallery(photo)?.webp ?? null) : null)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!caption.trim()) {
      setError('Caption wajib diisi.')
      return
    }
    if (!photo && !file) {
      setError('Pilih foto yang akan diunggah.')
      return
    }
    const parsedSortOrder = Number.parseInt(sortOrder, 10)
    if (!Number.isFinite(parsedSortOrder) || parsedSortOrder < 0) {
      setError('Urutan harus bilangan bulat mulai 0.')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const image = file ? await uploadGalleryImage(file) : undefined
      if (image) {
        discardPending()
        pendingVariants.current = image.variants
      }
      await saveGallery({
        data: {
          id: photo?.id,
          caption: caption.trim(),
          category,
          alt: alt.trim(),
          sortOrder: parsedSortOrder,
          visible,
          showOnHome,
          image,
        },
      })
      pendingVariants.current = null
      push(photo ? 'Foto diperbarui' : 'Foto ditambahkan', 'success')
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan foto.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormSection
        title="Berkas foto"
        description="JPEG, PNG, WebP, atau AVIF, maksimal 5 MB. Varian AVIF/WebP dibuat otomatis."
      >
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="w-full max-w-[220px] shrink-0 overflow-hidden rounded-xl border border-line bg-stone-100">
            {previewSource ? (
              <img
                src={previewSource}
                alt="Pratinjau foto"
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="grid aspect-[4/3] w-full place-items-center text-stone-400">
                <ImageIcon className="h-6 w-6" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <Field
              label={photo ? 'Ganti foto (opsional)' : 'Pilih foto'}
              htmlFor="gallery-file"
              hint={photo ? 'Biarkan kosong bila foto tidak diganti.' : undefined}
            >
              <input
                id="gallery-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={busy}
                onChange={(event) => {
                  discardPending()
                  setFile(event.target.files?.[0] ?? null)
                }}
                className="block w-full text-sm text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-800"
              />
            </Field>
            {file ? (
              <p className="text-[11px] text-stone-500">
                {file.name} · {(file.size / 1024).toFixed(0)} KB
              </p>
            ) : null}
            {photo ? (
              <p className="text-[11px] text-stone-500">
                Ukuran asli {photo.width}×{photo.height} px
              </p>
            ) : null}
          </div>
        </div>
      </FormSection>

      <FormSection title="Keterangan">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Caption" htmlFor="gallery-caption">
            <Input
              id="gallery-caption"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={120}
              placeholder="Contoh: Kegiatan muhadhoroh"
              disabled={busy}
            />
          </Field>
          <Field label="Kategori" htmlFor="gallery-category">
            <Select
              id="gallery-category"
              value={category}
              options={CATEGORY_OPTIONS}
              onChange={(value) => setCategory(value as GalleryCategory)}
              disabled={busy}
            />
          </Field>
        </div>
        <Field
          label="Teks alternatif"
          htmlFor="gallery-alt"
          hint="Digunakan pembaca layar dan saat gambar gagal dimuat."
        >
          <Input
            id="gallery-alt"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            maxLength={240}
            placeholder="Deskripsi singkat isi foto"
            disabled={busy}
          />
        </Field>
        <Field label="Urutan" htmlFor="gallery-sort-order" hint="Angka kecil tampil lebih dulu.">
          <Input
            id="gallery-sort-order"
            type="number"
            min={0}
            max={9999}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            disabled={busy}
            className="max-w-[140px]"
          />
        </Field>
      </FormSection>

      <FormSection title="Tampilan">
        <Switch
          id="gallery-visible"
          checked={visible}
          disabled={busy}
          onChange={(next) => {
            setVisible(next)
            if (!next) setShowOnHome(false)
          }}
          label="Tampilkan di halaman galeri"
          description="Halaman /galeri menampilkan foto yang aktif saja."
        />
        <Switch
          id="gallery-show-on-home"
          checked={visible && showOnHome}
          disabled={busy || !visible}
          onChange={setShowOnHome}
          label="Tampilkan di beranda"
          description="Ikut muncul di teaser galeri pada halaman beranda. Hanya berlaku bila foto ditampilkan di galeri."
        />
      </FormSection>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Batal
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Menyimpan…' : 'Simpan'}
        </Button>
      </div>
    </form>
  )
}
