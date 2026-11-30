import type { LyricRow } from '@/lib/types'

type RawLyricRow = {
  id?: unknown
  arab?: unknown
  latin?: unknown
}

/** Membersihkan baris lirik dari API/IndexedDB/JSON apa pun. */
export function toPlainLyrics(rows: readonly unknown[] | null | undefined): LyricRow[] {
  if (!Array.isArray(rows)) return []
  return (rows as RawLyricRow[])
    .map((row) => ({
      ...(row?.id != null ? { id: String(row.id) } : {}),
      arab: String(row?.arab ?? ''),
      latin: row?.latin == null ? null : String(row.latin),
    }))
    .filter((row) => row.arab.length > 0)
}