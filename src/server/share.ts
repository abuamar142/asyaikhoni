import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

import { db } from '@/db/client'
import { shareBundles } from '@/db/schema'
import type { LyricRow, ShareBundleView } from '@/lib/types'

const itemSchema = z.object({
  practice_id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  slug: z.string().max(120).optional(),
  lyrics: z
    .array(
      z.object({
        id: z.string().max(64).optional(),
        arab: z.string().max(6000),
        latin: z.string().max(6000).nullable().optional(),
      }),
    )
    .max(500),
  folder_path: z.string().max(300).nullable().optional(),
  sort_order: z.number().int().min(0).max(10000).optional(),
  version_at_share: z.number().int().min(1).max(1000).optional(),
})

const createSchema = z.object({
  title: z.string().trim().max(160).optional(),
  description: z.string().trim().max(500).optional(),
  items: z.array(itemSchema).min(1, 'Koleksi kosong').max(200),
})

function present(row: typeof shareBundles.$inferSelect): ShareBundleView {
  return {
    id: row.id,
    public_share_id: row.publicShareId,
    title: row.title,
    description: row.description,
    items: (row.items ?? []).map((item, index) => ({
      id: `${row.publicShareId}-${index}`,
      practice_id: item.practice_id,
      title: item.title,
      slug: item.slug,
      lyrics: item.lyrics as LyricRow[],
      folder_path: item.folder_path,
      sort_order: item.sort_order,
      version_at_share: item.version_at_share,
    })),
    created_at: row.createdAt.toISOString(),
  }
}

// Rate limit per instance: cukup untuk satu container. Kalau app di-scale,
// pindahkan hitungan ke Postgres/Redis.
const buckets = new Map<string, { count: number; resetAt: number }>()
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 12
const MAX_PAYLOAD_BYTES = 2_000_000

function clientIp(): string {
  const headers = getRequestHeaders()
  const forwarded = headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
}

function allowShare(): boolean {
  const ip = clientIp()
  const now = Date.now()
  if (buckets.size > 1_000) {
    for (const [key, item] of buckets) {
      if (item.resetAt <= now) buckets.delete(key)
    }
  }
  const bucket = buckets.get(ip)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return true
  }
  if (bucket.count >= MAX_PER_WINDOW) return false
  bucket.count += 1
  return true
}

export const createShare = createServerFn({ method: 'POST' })
  .validator(createSchema)
  .handler(async ({ data }): Promise<ShareBundleView> => {
    if (!allowShare()) {
      throw new Error('Terlalu banyak membuat link. Coba lagi sebentar.')
    }
    if (JSON.stringify(data).length > MAX_PAYLOAD_BYTES) {
      throw new Error('Koleksi terlalu besar. Kurangi jumlah atau panjang lirik.')
    }

    const publicShareId = crypto.randomUUID().replace(/-/g, '').slice(0, 8)
    const rows = await db
      .insert(shareBundles)
      .values({
        id: crypto.randomUUID(),
        publicShareId,
        title: data.title?.trim() || 'Koleksi Amalan',
        description: data.description?.trim() || '',
        items: data.items.map((item, index) => ({
          practice_id: item.practice_id,
          title: item.title,
          slug: item.slug || item.practice_id,
          lyrics: item.lyrics.map((lyric) => ({
            ...(lyric.id ? { id: lyric.id } : {}),
            arab: lyric.arab,
            latin: lyric.latin ?? null,
          })),
          folder_path: item.folder_path ?? null,
          sort_order: item.sort_order ?? index,
          version_at_share: item.version_at_share ?? 1,
        })),
      })
      .returning()

    const row = rows[0]
    if (!row) throw new Error('Gagal membuat link koleksi')
    return present(row)
  })

export const getShare = createServerFn({ method: 'GET' })
  .validator(z.object({ publicShareId: z.string().min(4).max(32) }))
  .handler(async ({ data }): Promise<ShareBundleView | null> => {
    const rows = await db
      .select()
      .from(shareBundles)
      .where(eq(shareBundles.publicShareId, data.publicShareId))
      .limit(1)
    const row = rows[0]
    return row ? present(row) : null
  })
