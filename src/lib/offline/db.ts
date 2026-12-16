import Dexie, { type Table } from 'dexie'

import type { LyricRow } from '@/lib/types'

/**
 * Bentuk baris IndexedDB dipertahankan apa adanya supaya koleksi offline
 * pengguna lama tetap terbaca. Nama field di sini adalah skema tersimpan,
 * bukan gaya penamaan kode baru.
 */
type LocalSavedPractice = {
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
  saved_amalan!: Table<LocalSavedPractice, number>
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

export async function ensureDbReady(): Promise<void> {
  if (!db.isOpen()) await db.open()
}

export type SavedSource = {
  id?: string
  title: string
  slug: string
  summary?: string | null
  contentVersion?: number
  updatedAt?: string
}

function localValues(
  source: SavedSource,
  lyrics: readonly unknown[] | null | undefined,
  folderId: number,
  savedAt: number,
): Omit<LocalSavedPractice, 'id'> {
  const plainLyrics = lyrics as LyricRow[] | null | undefined
  return {
    amalan_id: source.id ?? source.slug,
    judul: source.title,
    slug: source.slug,
    ringkasan: source.summary ?? null,
    lyrics: (plainLyrics ?? []).map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      arab: row.arab,
      latin: row.latin ?? null,
    })),
    content_version: source.contentVersion ?? 1,
    server_updated_at: source.updatedAt ?? new Date(savedAt).toISOString(),
    saved_at: savedAt,
    folder_id: folderId,
  }
}

export async function savePractice(
  source: SavedSource,
  lyrics: readonly unknown[] | null | undefined,
  folderId: number,
): Promise<void> {
  await ensureDbReady()
  const existing = await db.saved_amalan
    .where('[amalan_id+folder_id]')
    .equals([source.id ?? source.slug, folderId])
    .first()
  const values = localValues(source, lyrics, folderId, Date.now())

  if (existing?.id != null) {
    await db.saved_amalan.update(existing.id, values)
  } else {
    await db.saved_amalan.add(values)
  }
}

export type PracticeBatchItem = {
  source: SavedSource
  lyrics: readonly unknown[] | null | undefined
  folderId: number
}

/** Simpan banyak amalan dengan satu baca dan satu bulkPut, bukan 2N transaksi. */
export async function savePracticeBatch(items: readonly PracticeBatchItem[]): Promise<void> {
  if (items.length === 0) return
  await ensureDbReady()

  const ids = [...new Set(items.map((item) => item.source.id ?? item.source.slug))]
  const existing = await db.saved_amalan.where('amalan_id').anyOf(ids).toArray()
  const key = (practiceId: string, folderId: number) => `${practiceId}|${folderId}`
  const existingByKey = new Map(existing.map((row) => [key(row.amalan_id, row.folder_id), row]))
  const savedAt = Date.now()

  const rows: LocalSavedPractice[] = items.map((item) => {
    const values = localValues(item.source, item.lyrics, item.folderId, savedAt)
    const current = existingByKey.get(key(values.amalan_id, values.folder_id))
    return current?.id != null ? { ...values, id: current.id } : values
  })

  await db.saved_amalan.bulkPut(rows)
}

export async function removeSaved(id: number): Promise<void> {
  await ensureDbReady()
  await db.saved_amalan.delete(id)
}

export async function removeSavedBySlug(slug: string): Promise<void> {
  await ensureDbReady()
  await db.saved_amalan.where('slug').equals(slug).delete()
}

export async function getSavedBySlug(slug: string): Promise<LocalSavedPractice | undefined> {
  await ensureDbReady()
  return db.saved_amalan.where('slug').equals(slug).first()
}
