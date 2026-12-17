import type { GalleryCategory, GalleryPhoto, GalleryVariant } from './types'

export const GALLERY_CATEGORIES: readonly GalleryCategory[] = [
  'Building',
  'Facility',
  'Activity',
  'Detail',
]

/** Label kategori untuk teks UI berbahasa Indonesia. */
export const GALLERY_CATEGORY_LABELS: Record<GalleryCategory, string> = {
  Building: 'Gedung',
  Facility: 'Fasilitas',
  Activity: 'Kegiatan',
  Detail: 'Detail',
}

export const GALLERY_MAX_BYTES = 5 * 1024 * 1024

const GALLERY_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const

/**
 * Lebar varian yang dibuat untuk satu foto: 640/1024/1600 bila lebih kecil
 * dari sumber, ditambah lebar sumber (maksimal 1600) supaya foto kecil tidak
 * diperbesar. Urut menaik.
 */
export function planVariants(width: number): number[] {
  if (!Number.isInteger(width) || width < 1) return []
  const result = new Set<number>()
  for (const target of [640, 1024, 1600]) {
    if (target < width) result.add(target)
  }
  result.add(Math.min(width, 1600))
  return [...result].sort((a, b) => a - b)
}

/** Path unggahan yang aman dihapus: hanya di bawah /uploads/, tanpa traversal. */
export function isGalleryUploadUrl(url: string): boolean {
  return url.startsWith('/uploads/') && !url.includes('..')
}

/**
 * URL unggahan dari `candidates` yang tidak direferensikan baris galeri mana
 * pun. Aset statis `/galeri/` tidak pernah dikembalikan.
 */
export function unreferencedUploadUrls(
  candidates: GalleryVariant[],
  rows: { variants: GalleryVariant[] }[],
): string[] {
  const referenced = new Set<string>()
  for (const row of rows) {
    for (const item of row.variants) {
      referenced.add(item.avif)
      referenced.add(item.webp)
    }
  }
  const result: string[] = []
  const seen = new Set<string>()
  for (const item of candidates) {
    for (const url of [item.avif, item.webp]) {
      if (!isGalleryUploadUrl(url) || referenced.has(url) || seen.has(url)) continue
      seen.add(url)
      result.push(url)
    }
  }
  return result
}

/** Validasi ringan file sebelum diproses sharp. Null berarti lolos. */
export function validateGalleryFile(file: { type: string; size: number }): string | null {
  if (!(GALLERY_MIME as readonly string[]).includes(file.type)) {
    return 'Tipe file harus JPEG, PNG, WebP, atau AVIF.'
  }
  if (file.size <= 0) return 'File kosong.'
  if (file.size > GALLERY_MAX_BYTES) return 'Ukuran foto maksimal 5 MB.'
  return null
}

export function gallerySrcSet(
  variants: GalleryVariant[],
  format: 'avif' | 'webp',
): string {
  return variants.map((item) => `${item[format]} ${item.width}w`).join(', ')
}

/** Pilih varian sumber cadangan: yang terbesar sebelum 1600, atau terakhir. */
export function fallbackGallery(photo: Pick<GalleryPhoto, 'variants'>): GalleryVariant | undefined {
  if (photo.variants.length === 0) return undefined
  return photo.variants[Math.min(1, photo.variants.length - 1)] ?? photo.variants[0]
}
