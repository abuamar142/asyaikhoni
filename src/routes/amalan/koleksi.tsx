import { createFileRoute, Link } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Bookmark,
  ChevronRight,
  FolderPlus,
  Home,
  Share2,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToast } from '@/components/providers'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHero,
} from '@/components/ui'
import { db, ensureDbReady, removeSaved } from '@/lib/offline/db'
import {
  buildBreadcrumb,
  collectDescendants,
  createFolder,
  deleteFolder,
  getFolderPath,
} from '@/lib/offline/folders'
import { publishShare } from '@/lib/offline/share'

export const Route = createFileRoute('/amalan/koleksi')({
  head: () => ({
    meta: [
      { title: 'Koleksi Saya — PPTQ Asy-Syaikhoni' },
      { name: 'description', content: 'Amalan yang disimpan untuk dibaca tanpa koneksi.' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: KoleksiPage,
})

function KoleksiPage() {
  const { push } = useToast()
  const [folderId, setFolderId] = useState(0)
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [parentId, setParentId] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [shareLocal, setShareLocal] = useState(false)
  const [busy, setBusy] = useState(false)

  const folders = useLiveQuery(async () => {
    await ensureDbReady()
    return db.folders.orderBy('name').toArray()
  }, [], [])

  const saved = useLiveQuery(async () => {
    await ensureDbReady()
    return db.saved_amalan.orderBy('saved_at').reverse().toArray()
  }, [], [])

  const visibleFolders = useMemo(() => {
    if (folderId === 0) return (folders ?? []).filter((folder) => folder.parent_id == null)
    return (folders ?? []).filter((folder) => folder.parent_id === folderId)
  }, [folders, folderId])

  const currentSaved = useMemo(
    () => (saved ?? []).filter((row) => row.folder_id === folderId),
    [saved, folderId],
  )

  const breadcrumb = useMemo(
    () => (folderId === 0 ? [] : buildBreadcrumb(folderId, folders ?? [])),
    [folderId, folders],
  )

  async function handleCreateFolder() {
    if (!folderName.trim()) return
    setBusy(true)
    try {
      await createFolder(folderName.trim(), parentId)
      setFolderName('')
      setNewFolderOpen(false)
      push('Folder dibuat', 'success')
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal membuat folder', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteFolder() {
    if (pendingDelete == null) return
    setBusy(true)
    try {
      await deleteFolder(pendingDelete, folders ?? [])
      setPendingDelete(null)
      if (folderId === pendingDelete) setFolderId(0)
      push('Folder dihapus', 'info')
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal menghapus folder', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleShare() {
    const rows =
      folderId === 0
        ? (saved ?? [])
        : (saved ?? []).filter((row) =>
            collectDescendants(folderId, folders ?? []).includes(row.folder_id),
          )

    if (rows.length === 0) {
      push('Belum ada amalan untuk dibagikan', 'info')
      return
    }

    setBusy(true)
    try {
      const folderName = breadcrumb.at(-1)?.name ?? 'Koleksi utama'
      const result = await publishShare({
        title: folderId === 0 ? 'Koleksi Amalan' : `Koleksi ${folderName}`,
        description: 'Dibagikan dari PPTQ Asy-Syaikhoni',
        items: rows.map((row, index) => ({
          amalan_id: row.amalan_id,
          title: row.judul,
          slug: row.slug,
          lyrics: row.lyrics.map((lyric) => ({
            ...(lyric.id ? { id: lyric.id } : {}),
            arab: lyric.arab,
            latin: lyric.latin ?? null,
          })),
          folder_path: row.folder_id === 0 ? null : getFolderPath(
            folders?.find((folder) => folder.id === row.folder_id) ?? { id: 0, name: '', parent_id: null },
            folders ?? [],
          ),
          sort_order: index,
          version_at_share: row.content_version,
        })),
      })
      const url = `${window.location.origin}/amalan/share/${result.id}`
      setShareUrl(url)
      setShareLocal(result.isLocal)
      setShareOpen(true)
    } catch (error) {
      push(error instanceof Error ? error.message : 'Gagal membuat link', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      push('Link disalin', 'success')
    } catch {
      push('Salin manual dari kolom link', 'info')
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow="Koleksi pribadi · offline"
          eyebrowAccent="Tersimpan di perangkat"
          title="Koleksi"
          titleAccent="Amalan Saya"
          description="Atur amalan dalam folder, bagikan sebagai koleksi, dan baca kapan saja tanpa koneksi."
          actions={
            <>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 py-1 pr-3 pl-1 text-[13px] font-medium text-emerald-900">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white">
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="font-semibold">{saved?.length ?? 0}</span> amalan
                <span className="h-4 w-px bg-emerald-200" />
                <span className="text-xs text-emerald-700">{folders?.length ?? 0} folder</span>
              </span>
              <Button variant="secondary" pill onClick={() => setNewFolderOpen(true)}>
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                Folder Baru
              </Button>
              <Button pill onClick={handleShare} disabled={busy}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Bagikan
              </Button>
            </>
          }
          aside={
            <>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Tersimpan
              </p>
              <p className="font-serif text-5xl font-light tracking-[-0.04em] text-ink">
                {String(saved?.length ?? 0).padStart(2, '0')}
              </p>
              <p className="mt-1.5 text-sm text-stone-500">amalan di perangkat</p>
            </>
          }
        />

        <section className="mx-auto max-w-[1280px] px-5 py-8 sm:px-6">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Breadcrumb folder">
            <button
              type="button"
              onClick={() => setFolderId(0)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-medium text-stone-600 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Koleksi utama
            </button>
            {breadcrumb.map((folder) => (
              <span key={folder.id} className="inline-flex items-center gap-1.5">
                <ChevronRight className="h-3 w-3 text-stone-400" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setFolderId(folder.id!)}
                  className="rounded-full px-2 py-1 font-medium text-stone-600 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {folder.name}
                </button>
              </span>
            ))}
          </nav>

          {visibleFolders.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleFolders.map((folder) => (
                <div key={folder.id} className="group relative rounded-xl border border-line bg-white p-4">
                  <button
                    type="button"
                    onClick={() => setFolderId(folder.id!)}
                    className="flex w-full items-center gap-2 text-left text-sm font-semibold text-stone-800 hover:text-emerald-800"
                  >
                    <FolderPlus className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <p className="mt-1 text-[11px] text-stone-400">
                    {(saved ?? []).filter((row) => row.folder_id === folder.id).length} amalan
                  </p>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(folder.id!)}
                    aria-label={`Hapus folder ${folder.name}`}
                    className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-stone-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {currentSaved.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="Folder ini masih kosong"
                description="Buka katalog amalan lalu tekan tombol simpan untuk menambah koleksi."
                action={
                  <Link
                    to="/amalan"
                    className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white"
                  >
                    Cari amalan
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentSaved.map((row) => (
                <article key={row.id} className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to="/amalan/$slug"
                      params={{ slug: row.slug }}
                      className="min-w-0 flex-1 font-serif text-lg leading-snug font-semibold text-stone-900 hover:text-emerald-800"
                    >
                      {row.judul}
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        if (row.id != null) {
                          await removeSaved(row.id)
                          push('Dihapus dari koleksi', 'info')
                        }
                      }}
                      aria-label={`Hapus ${row.judul}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {row.ringkasan ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-500">{row.ringkasan}</p>
                  ) : null}
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Badge tone="neutral">{row.lyrics.length} baris</Badge>
                    <span className="text-[11px] text-stone-400">
                      v{row.content_version}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />

      <Modal
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        title="Folder baru"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewFolderOpen(false)} disabled={busy}>
              Batal
            </Button>
            <Button onClick={handleCreateFolder} disabled={busy || !folderName.trim()}>
              {busy ? 'Membuat…' : 'Buat folder'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nama folder">
            <Input
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              placeholder="Misal: Sholawat pagi"
              autoFocus
            />
          </Field>
          {(folders ?? []).length > 0 ? (
            <Field label="Induk folder">
              <select
                value={parentId ?? ''}
                onChange={(event) => setParentId(event.target.value ? Number(event.target.value) : null)}
                className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm"
              >
                <option value="">Koleksi utama</option>
                {(folders ?? []).map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {getFolderPath(folder, folders ?? [])}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Link koleksi"
        footer={
          <Button onClick={handleCopy}>Salin link</Button>
        }
      >
        <p className="text-sm text-stone-600">
          Link ini bisa dibuka siapa saja yang kamu beri. Lirik dibekukan saat link dibuat.
        </p>
        <Input className="mt-3" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} />
        {shareLocal ? (
          <p className="mt-2 text-[11px] text-amber-700">
            Dibuat offline: link hanya bisa dibuka di perangkat ini.
          </p>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={pendingDelete != null}
        title="Hapus folder?"
        description="Folder beserta subfolder dan amalan di dalamnya akan dihapus dari perangkat. Amalan aslinya tidak terhapus dari katalog."
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDeleteFolder}
      />
    </div>
  )
}