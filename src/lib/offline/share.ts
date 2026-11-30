import type { ShareBundleView } from '@/lib/types'
import { createShare, getShare } from '@/server/share'

const LOCAL_PREFIX = 'share_bundle:'

export type SharePayload = {
  title?: string
  description?: string
  items: {
    amalan_id: string
    title: string
    slug: string
    lyrics: { id?: string; arab: string; latin: string | null }[]
    folder_path: string | null
    sort_order: number
    version_at_share: number
  }[]
}

export type PublishResult = { id: string; isLocal: boolean }

function isNetworkFailure(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | null
  const message = e?.message ?? String(error)
  return (
    e?.name === 'TypeError' ||
    /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(message)
  )
}

function newLocalId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 8)
}

/** Share ke server; kalau offline, bundle disimpan lokal agar link tetap bisa dibuka. */
export async function publishShare(payload: SharePayload): Promise<PublishResult> {
  const plain = JSON.parse(JSON.stringify(payload)) as SharePayload
  try {
    const bundle = await createShare({ data: plain })
    return { id: bundle.public_share_id, isLocal: false }
  } catch (error) {
    if (!isNetworkFailure(error)) throw error

    const id = newLocalId()
    const local: ShareBundleView = {
      id,
      public_share_id: id,
      title: plain.title ?? 'Koleksi Amalan',
      description: plain.description ?? '',
      items: plain.items.map((item, index) => ({
        id: `${id}-${index}`,
        ...item,
      })),
      created_at: new Date().toISOString(),
    }
    localStorage.setItem(`${LOCAL_PREFIX}${id}`, JSON.stringify(local))
    return { id, isLocal: true }
  }
}

export async function fetchShareBundle(id: string): Promise<ShareBundleView | null> {
  try {
    const bundle = await getShare({ data: { publicShareId: id } })
    if (bundle) return bundle
  } catch {
    // offline: coba bundle lokal di bawah
  }

  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${id}`)
    return raw ? (JSON.parse(raw) as ShareBundleView) : null
  } catch {
    return null
  }
}