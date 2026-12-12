import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { PageHeader, Panel, RowAction } from '@/components/admin/kit'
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
      <PageHeader
        title="Kategori amalan"
        description={`${categories.length} kategori. Kategori yang masih dipakai amalan tidak bisa dihapus.`}
        actions={
          <Button onClick={() => openEdit(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Kategori baru
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada kategori"
          description="Kategori dipakai untuk mengelompokkan amalan di katalog publik."
          action={<Button onClick={() => openEdit(null)}>Buat kategori</Button>}
        />
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Daftar kategori amalan, {categories.length} baris.</caption>
              <thead className="border-b border-line bg-admin-head text-[10.5px] font-semibold tracking-[0.08em] text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Nama
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold sm:table-cell">
                    Slug
                  </th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">
                    Deskripsi
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {categories.map((category) => (
                  <tr key={category.id} className="transition-colors hover:bg-admin-head/70">
                    <td className="px-4 py-3 font-semibold text-stone-800">{category.nama}</td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-stone-500 sm:table-cell">
                      {category.slug}
                    </td>
                    <td className="hidden max-w-[52ch] px-4 py-3 text-xs leading-relaxed text-stone-500 md:table-cell">
                      {category.deskripsi || '—'}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-0.5">
                        <RowAction
                          label={`Edit ${category.nama}`}
                          onClick={() => openEdit(category)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowAction>
                        <RowAction
                          label={`Hapus ${category.nama}`}
                          tone="danger"
                          onClick={() => setPendingDelete(category)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowAction>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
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
              onChange={(event) =>
                setForm((prev) => ({ ...prev, deskripsi: event.target.value }))
              }
            />
          </Field>
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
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
