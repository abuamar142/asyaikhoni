import Dexie, { type Table } from 'dexie'

import type { LyricRow } from '@/lib/types'

export type LocalSavedAmalan = {
  id?: number
  amalan_id: string
  judul: string
  slug: string
  ringkasan: string | null
  lyrics: LyricRow[]
  content_version: number
  server_updated_at: string
  saved_at: number
  folder_id: number
}

export type LocalFolder = {
  id?: number
  name: string
  parent_id: number | null
  created_at: number
  updated_at: number
}

/**
 * Koleksi offline. Nama sengaja baru (bukan `AmalanOfflineDB` milik app Vue
 * lama): tidak ada user yang perlu dimigrasi, dan skema mulai dari v1 bersih.
 */
class MyDatabase extends Dexie {
  saved_amalan!: Table<LocalSavedAmalan, number>
  folders!: Table<LocalFolder, number>

  constructor() {
    super('AsyaikhoniOfflineDB')
    this.version(1).stores({
      saved_amalan: '++id, &[amalan_id+folder_id], folder_id, amalan_id, slug, saved_at',
      folders: '++id, name, parent_id',
    })
  }
}

export const db = new MyDatabase()

export function isIndexedDBAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined'
  } catch {
    return false
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!db.isOpen()) await db.open()
}

export type SavedSource = {
  id?: string
  judul: string
  slug: string
  ringkasan?: string | null
  content_version?: number
  updatedAt?: string
}

export async function saveAmalan(
  source: SavedSource,
  lyrics: readonly unknown[] | null | undefined,
  folderId: number,
): Promise<void> {
  await ensureDbReady()
  const existing = await db.saved_amalan
    .where('[amalan_id+folder_id]')
    .equals([source.id ?? source.slug, folderId])
    .first()

  const plainLyrics = lyrics as LyricRow[] | null | undefined
  const values: Omit<LocalSavedAmalan, 'id'> = {
    amalan_id: source.id ?? source.slug,
    judul: source.judul,
    slug: source.slug,
    ringkasan: source.ringkasan ?? null,
    lyrics: (plainLyrics ?? []).map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      arab: row.arab,
      latin: row.latin ?? null,
    })),
    content_version: source.content_version ?? 1,
    server_updated_at: source.updatedAt ?? new Date().toISOString(),
    saved_at: Date.now(),
    folder_id: folderId,
  }

  if (existing?.id != null) {
    await db.saved_amalan.update(existing.id, values)
  } else {
    await db.saved_amalan.add(values)
  }
}

export async function isSaved(amalanId: string, folderId: number): Promise<boolean> {
  await ensureDbReady()
  const row = await db.saved_amalan.where('[amalan_id+folder_id]').equals([amalanId, folderId]).first()
  return Boolean(row)
}

export async function removeSaved(id: number): Promise<void> {
  await ensureDbReady()
  await db.saved_amalan.delete(id)
}

export async function removeSavedBySlug(slug: string): Promise<void> {
  await ensureDbReady()
  await db.saved_amalan.where('slug').equals(slug).delete()
}

export async function getSavedBySlug(slug: string): Promise<LocalSavedAmalan | undefined> {
  await ensureDbReady()
  return db.saved_amalan.where('slug').equals(slug).first()
}