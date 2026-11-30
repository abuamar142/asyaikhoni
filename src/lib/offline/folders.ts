import { db, ensureDbReady, type LocalFolder } from './db'

export type Folder = Pick<LocalFolder, 'id' | 'name' | 'parent_id'>

export async function createFolder(name: string, parentId: number | null): Promise<number> {
  await ensureDbReady()
  const now = Date.now()
  return db.folders.add({ name: name.trim(), parent_id: parentId, created_at: now, updated_at: now })
}

export async function renameFolder(id: number, name: string): Promise<void> {
  await ensureDbReady()
  await db.folders.update(id, { name: name.trim(), updated_at: Date.now() })
}

/** Menghapus folder beserta turunannya; amalan di dalamnya tidak dihapus. */
export async function deleteFolder(id: number, folders: Folder[]): Promise<void> {
  await ensureDbReady()
  const ids = collectDescendants(id, folders)
  await db.transaction('rw', db.folders, db.saved_amalan, async () => {
    await db.saved_amalan.where('folder_id').anyOf(ids).delete()
    await db.folders.bulkDelete(ids)
  })
}

export function hasChildren(id: number, folders: Folder[]): boolean {
  return folders.some((folder) => (folder.parent_id ?? null) === id)
}

export function getFolderDepth(id: number, folders: Folder[]): number {
  let depth = 0
  let current: number | null = folders.find((folder) => folder.id === id)?.parent_id ?? null
  const visited = new Set<number>()
  while (current != null && !visited.has(current) && depth < 20) {
    visited.add(current)
    const parent = folders.find((folder) => folder.id === current)
    if (!parent) break
    depth += 1
    current = parent.parent_id ?? null
  }
  return depth
}

export function buildBreadcrumb(id: number | null, folders: Folder[]): Folder[] {
  if (id == null) return []
  const path: Folder[] = []
  let current: number | null = id
  const visited = new Set<number>()
  while (current != null && !visited.has(current) && path.length < 20) {
    visited.add(current)
    const folder = folders.find((item) => item.id === current)
    if (!folder) break
    path.unshift(folder)
    current = folder.parent_id ?? null
  }
  return path
}

export function getFolderPath(folder: Folder, folders: Folder[]): string {
  return buildBreadcrumb(folder.id ?? null, folders).map((item) => item.name).join(' / ')
}

export function collectDescendants(rootId: number, folders: Folder[]): number[] {
  const result: number[] = []
  const visited = new Set<number>([rootId])
  const queue: number[] = [rootId]
  while (queue.length > 0 && result.length < 1000) {
    const current = queue.shift()!
    result.push(current)
    for (const folder of folders) {
      if (folder.id == null || visited.has(folder.id)) continue
      if ((folder.parent_id ?? null) === current) {
        visited.add(folder.id)
        queue.push(folder.id)
      }
    }
  }
  return result
}