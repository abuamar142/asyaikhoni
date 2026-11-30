import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/providers'
import { Button, ConfirmDialog, EmptyState, Field, Input, Modal, Textarea } from '@/components/ui'
import type { Kategori } from '@/lib/types'
import { deleteKategori, listKategori, saveKategori } from '@/server/kategori'

export const Route = createFileRoute('/admin/kategori')({
  loader: async () => listKategori(),
  component: KategoriAdminPage,
})

function KategoriAdminPage() {
  const categories = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate({ from: '/admin/kategori' })
  const { push } = useToast()
  const [editing, setEditing] = useState<Kategori | null | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<Kategori | null>(null)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ nama: '', slug: '', deskripsi: '' })
  const [error, setError] = useState<string | null>(null)

  function openEdit(category: Kategori | null) {
    setEditing(category)
    setForm({
      nama: category?.nama ?? '',
      slug: category?.slug ?? '',
      deskripsi: category?.deskripsi ?? '',
    })
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await saveKategori({
        data: {
          id: editing?.id,
          nama: form.nama,
          slug: form.slug || undefined,
          deskripsi: form.deskripsi,
        },
      })
      push(editing ? 'Kategori diperbarui' : 'Kategori dibuat', 'success')
      setEditing(undefined)
      await router.invalidate()
      await navigate({ to: '/admin/kategori' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await deleteKategori({ data: { id: pendingDelete.id } })
      push('Kategori dihapus', 'success')
      setPendingDelete(null)
      await router.invalidate()
    } catch (err) {
      push(err instanceof Error ? err.message : 'Gagal menghapus', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink">Kategori amalan</h1>
          <p className="mt-1 text-xs text-stone-500">
            {categories.length} kategori. Kategori yang masih dipakai amalan tidak bisa dihapus.
          </p>
        </div>
        <Button onClick={() => openEdit(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Kategori baru
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState title="Belum ada kategori" action={<Button onClick={() => openEdit(null)}>Buat kategori</Button>} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-stone-50 text-[11px] tracking-wide text-stone-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Nama</th>
                <th className="px-4 py-3 font-semibold">Slug</th>
                <th className="px-4 py-3 font-semibold">Deskripsi</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-stone-50/60">
                  <td className="px-4 py-3 font-semibold text-stone-800">{category.nama}</td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-500">{category.slug}</td>
                  <td className="px-4 py-3 text-xs text-stone-500">{category.deskripsi || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(category)} aria-label={`Edit ${category.nama}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPendingDelete(category)}
                        aria-label={`Hapus ${category.nama}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? `Edit ${editing.nama}` : 'Kategori baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nama" htmlFor="nama">
            <Input
              id="nama"
              value={form.nama}
              onChange={(event) => setForm((prev) => ({ ...prev, nama: event.target.value }))}
              required
            />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Kosongkan untuk dibuat otomatis dari nama.">
            <Input
              id="slug"
              value={form.slug}
              onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))}
              placeholder="sholawat"
            />
          </Field>
          <Field label="Deskripsi" htmlFor="deskripsi">
            <Textarea
              id="deskripsi"
              rows={3}
              value={form.deskripsi}
              onChange={(event) => setForm((prev) => ({ ...prev, deskripsi: event.target.value }))}
            />
          </Field>
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={() => setEditing(undefined)} disabled={busy}>
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete != null}
        title="Hapus kategori?"
        description={`Kategori ${pendingDelete?.nama ?? ''} akan dihapus permanen bila tidak dipakai amalan.`}
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}