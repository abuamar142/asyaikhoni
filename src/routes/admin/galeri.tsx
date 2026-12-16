import { createFileRoute, useRouter } from '@tanstack/react-router'
import { ChevronDown, ChevronUp, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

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
import { GALERI_KATEGORI, fallbackGaleri } from '@/lib/galeri'
import type { GaleriFoto, GaleriKategori, GaleriVarian } from '@/lib/types'
import { deleteGaleri, geserGaleri, listGaleriAdmin, saveGaleri } from '@/server/galeri'

export const Route = createFileRoute('/admin/galeri')({
  loader: async () => listGaleriAdmin(),
  component: GaleriAdminPage,
})

const KATEGORI_OPTIONS = GALERI_KATEGORI.map((value) => ({ value, label: value }))

type GaleriGambar = {
  width: number
  height: number
  varian: GaleriVarian[]
}

async function unggahGaleri(file: File): Promise<GaleriGambar> {
  const body = new FormData()
  body.append('file', file)
  const response = await fetch('/api/upload-galeri', { method: 'POST', body })
  const json = (await response.json().catch(() => null)) as
    | { error?: string; width?: number; height?: number; varian?: GaleriVarian[] }
    | null
  if (!response.ok) throw new Error(json?.error || 'Gagal mengunggah foto.')
  if (!json?.width || !json.height || !json.varian) {
    throw new Error('Respon unggah tidak valid.')
  }
  return { width: json.width, height: json.height, varian: json.varian }
}

function GaleriAdminPage() {
  const fotos = Route.useLoaderData()
  const router = useRouter()
  const { push } = useToast()
  const [editing, setEditing] = useState<GaleriFoto | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<GaleriFoto | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [moving, setMoving] = useState<string | null>(null)

  const nextUrutan = fotos.reduce((max, foto) => Math.max(max, foto.urutan), 0) + 1

  async function handleMove(foto: GaleriFoto, arah: 'naik' | 'turun') {
    setMoving(foto.id)
    try {
      await geserGaleri({ data: { id: foto.id, arah } })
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
      await deleteGaleri({ data: { id: pendingDelete.id } })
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
        description={`${fotos.length} foto. Urutan menentukan tampilan di halaman /galeri; foto bertanda Beranda ikut tampil di teaser beranda.`}
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Foto baru
          </Button>
        }
      />

      {fotos.length === 0 ? (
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
              <caption className="sr-only">Daftar foto galeri, {fotos.length} baris.</caption>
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
                {fotos.map((foto) => {
                  const thumb = fallbackGaleri(foto)?.webp
                  return (
                    <tr key={foto.id} className="transition-colors hover:bg-admin-head/70">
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
                            <p className="truncate font-semibold text-stone-800">{foto.caption}</p>
                            <p className="mt-0.5 max-w-[42ch] truncate text-[11px] text-stone-500">
                              {foto.alt || 'Tanpa teks alternatif'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-stone-600 sm:table-cell">
                        {foto.kategori}
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-stone-500 md:table-cell">
                        {foto.urutan}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {foto.tampil ? (
                            <Badge tone="success">Galeri</Badge>
                          ) : (
                            <Badge>Disembunyikan</Badge>
                          )}
                          {foto.tampilBeranda ? <Badge tone="warning">Beranda</Badge> : null}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-0.5">
                          <RowAction
                            label={`Naikkan ${foto.caption}`}
                            onClick={() => void handleMove(foto, 'naik')}
                          >
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction
                            label={`Turunkan ${foto.caption}`}
                            onClick={() => void handleMove(foto, 'turun')}
                          >
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction label={`Edit ${foto.caption}`} onClick={() => setEditing(foto)}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </RowAction>
                          <RowAction
                            label={`Hapus ${foto.caption}`}
                            tone="danger"
                            onClick={() => setPendingDelete(foto)}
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
          <GaleriForm
            key={editing?.id ?? `baru-${nextUrutan}`}
            foto={editing}
            defaultUrutan={nextUrutan}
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

function GaleriForm({
  foto,
  defaultUrutan,
  onDone,
  onCancel,
}: {
  foto: GaleriFoto | null
  defaultUrutan: number
  onDone: () => void
  onCancel: () => void
}) {
  const { push } = useToast()
  const [caption, setCaption] = useState(foto?.caption ?? '')
  const [kategori, setKategori] = useState<GaleriKategori>(foto?.kategori ?? 'Kegiatan')
  const [alt, setAlt] = useState(foto?.alt ?? '')
  const [urutan, setUrutan] = useState(String(foto?.urutan ?? defaultUrutan))
  const [tampil, setTampil] = useState(foto?.tampil ?? true)
  const [tampilBeranda, setTampilBeranda] = useState(foto?.tampilBeranda ?? false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const tampilanFoto = preview ?? (foto ? (fallbackGaleri(foto)?.webp ?? null) : null)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!caption.trim()) {
      setError('Caption wajib diisi.')
      return
    }
    if (!foto && !file) {
      setError('Pilih foto yang akan diunggah.')
      return
    }
    const angkaUrutan = Number.parseInt(urutan, 10)
    if (!Number.isFinite(angkaUrutan) || angkaUrutan < 0) {
      setError('Urutan harus bilangan bulat mulai 0.')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const gambar = file ? await unggahGaleri(file) : undefined
      await saveGaleri({
        data: {
          id: foto?.id,
          caption: caption.trim(),
          kategori,
          alt: alt.trim(),
          urutan: angkaUrutan,
          tampil,
          tampilBeranda,
          gambar,
        },
      })
      push(foto ? 'Foto diperbarui' : 'Foto ditambahkan', 'success')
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
            {tampilanFoto ? (
              <img
                src={tampilanFoto}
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
              label={foto ? 'Ganti foto (opsional)' : 'Pilih foto'}
              htmlFor="berkas-galeri"
              hint={foto ? 'Biarkan kosong bila foto tidak diganti.' : undefined}
            >
              <input
                id="berkas-galeri"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={busy}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="block w-full text-sm text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-800"
              />
            </Field>
            {file ? (
              <p className="text-[11px] text-stone-500">
                {file.name} · {(file.size / 1024).toFixed(0)} KB
              </p>
            ) : null}
            {foto ? (
              <p className="text-[11px] text-stone-500">
                Ukuran asli {foto.width}×{foto.height} px
              </p>
            ) : null}
          </div>
        </div>
      </FormSection>

      <FormSection title="Keterangan">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Caption" htmlFor="caption-galeri">
            <Input
              id="caption-galeri"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={120}
              placeholder="Contoh: Kegiatan muhadhoroh"
              disabled={busy}
            />
          </Field>
          <Field label="Kategori" htmlFor="kategori-galeri">
            <Select
              id="kategori-galeri"
              value={kategori}
              options={KATEGORI_OPTIONS}
              onChange={(value) => setKategori(value as GaleriKategori)}
              disabled={busy}
            />
          </Field>
        </div>
        <Field
          label="Teks alternatif"
          htmlFor="alt-galeri"
          hint="Digunakan pembaca layar dan saat gambar gagal dimuat."
        >
          <Input
            id="alt-galeri"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            maxLength={240}
            placeholder="Deskripsi singkat isi foto"
            disabled={busy}
          />
        </Field>
        <Field label="Urutan" htmlFor="urutan-galeri" hint="Angka kecil tampil lebih dulu.">
          <Input
            id="urutan-galeri"
            type="number"
            min={0}
            max={9999}
            value={urutan}
            onChange={(event) => setUrutan(event.target.value)}
            disabled={busy}
            className="max-w-[140px]"
          />
        </Field>
      </FormSection>

      <FormSection title="Tampilan">
        <Switch
          id="tampil-galeri"
          checked={tampil}
          disabled={busy}
          onChange={(next) => {
            setTampil(next)
            if (!next) setTampilBeranda(false)
          }}
          label="Tampilkan di halaman galeri"
          description="Halaman /galeri menampilkan foto yang aktif saja."
        />
        <Switch
          id="tampil-beranda"
          checked={tampil && tampilBeranda}
          disabled={busy || !tampil}
          onChange={setTampilBeranda}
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
