import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'

import { Button, Field, Input, Modal, Select } from '@/components/ui'
import { createFolder, getFolderPath } from '@/lib/offline/folders'
import { db } from '@/lib/offline/db'

export function useFolders() {
  return useLiveQuery(async () => db.folders.orderBy('name').toArray(), [], [])
}

export function FolderPicker({
  open,
  onClose,
  onSelect,
  title = 'Simpan ke koleksi',
}: {
  open: boolean
  onClose: () => void
  onSelect: (folderId: number) => void | Promise<void>
  title?: string
}) {
  const folders = useFolders()
  const [newName, setNewName] = useState('')
  const [parentId, setParentId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const options = useMemo(
    () =>
      (folders ?? []).map((folder) => ({
        id: folder.id!,
        label: getFolderPath(folder, folders ?? []),
      })),
    [folders],
  )

  async function handleCreate() {
    if (!newName.trim()) return
    setBusy(true)
    try {
      await createFolder(newName.trim(), parentId)
      setNewName('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <button
          type="button"
          onClick={async () => {
            await onSelect(0)
            onClose()
          }}
          className="flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left text-sm font-medium text-stone-700 hover:border-emerald-200 hover:bg-emerald-50"
        >
          Koleksi utama
          <span className="text-xs text-stone-400">folder 0</span>
        </button>

        <div className="max-h-64 space-y-1.5 overflow-auto">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={async () => {
                await onSelect(option.id)
                onClose()
              }}
              className="flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-2.5 text-left text-sm text-stone-700 hover:border-emerald-200 hover:bg-emerald-50"
            >
              <span className="truncate">{option.label}</span>
              <span className="text-xs text-stone-400">pilih</span>
            </button>
          ))}
          {(folders ?? []).length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 px-4 py-5 text-center text-xs text-stone-500">
              Belum ada folder. Buat satu di bawah.
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-line bg-paper p-4">
          <p className="text-xs font-semibold text-stone-700">Folder baru</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
            <Input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Nama folder"
              aria-label="Nama folder baru"
            />
            <Button onClick={handleCreate} disabled={busy || !newName.trim()}>
              {busy ? 'Membuat…' : 'Buat'}
            </Button>
          </div>
          {options.length > 0 ? (
            <Field label="Induk folder" className="mt-3">
              <Select
                value={parentId ?? ''}
                onChange={(event) => setParentId(event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">Folder utama</option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
        </div>
      </div>
    </Modal>
  )
}