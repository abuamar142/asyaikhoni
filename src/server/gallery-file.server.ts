import { mkdir, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'

import sharp from 'sharp'

import { planVariants } from '@/lib/gallery'
import type { GalleryVariant } from '@/lib/types'

function uploadDir(): string {
  return process.env.UPLOAD_DIR ?? './uploads'
}

/** Hanya berkas di folder upload yang boleh dihapus; aset statis tidak. */
function isUploadFile(url: string): boolean {
  return url.startsWith('/uploads/') && !url.includes('..')
}

export type ProcessedPhotoResult = {
  width: number
  height: number
  variants: GalleryVariant[]
}

/**
 * Menghasilkan varian AVIF dan WebP dari satu foto unggahan. Semua varian
 * ditulis ke UPLOAD_DIR (bukan public/galeri) supaya ikut volume produksi.
 * Bila salah satu langkah gagal, berkas yang sudah ditulis dibersihkan.
 */
export async function processGalleryPhoto(bytes: Uint8Array): Promise<ProcessedPhotoResult> {
  const meta = await sharp(bytes, { failOn: 'error' }).metadata()
  const rotated = (meta.orientation ?? 1) >= 5
  const width = rotated ? meta.height : meta.width
  const height = rotated ? meta.width : meta.height
  if (!width || !height) throw new Error('Dimensi gambar tidak valid.')
  if (width < 120 || height < 120) throw new Error('Foto terlalu kecil (minimal 120 px).')

  const dir = uploadDir()
  await mkdir(dir, { recursive: true })
  const id = crypto.randomUUID().slice(0, 12)
  const variants: GalleryVariant[] = []
  const written: string[] = []

  try {
    for (const targetWidth of planVariants(width)) {
      const avifName = `gallery-${id}-${targetWidth}.avif`
      const webpName = `gallery-${id}-${targetWidth}.webp`
      const resized = () =>
        sharp(bytes, { failOn: 'error' })
          .rotate()
          .resize({ width: targetWidth, withoutEnlargement: true })
      await Promise.all([
        resized().avif({ quality: 52, effort: 4 }).toFile(join(dir, avifName)),
        resized().webp({ quality: 78 }).toFile(join(dir, webpName)),
      ])
      written.push(avifName, webpName)
      variants.push({
        width: targetWidth,
        avif: `/uploads/${avifName}`,
        webp: `/uploads/${webpName}`,
      })
    }
    return { width, height, variants }
  } catch (error) {
    await Promise.all(
      written.map((name) => unlink(join(dir, name)).catch(() => undefined)),
    )
    throw error
  }
}

/** Hapus semua berkas unggahan milik satu foto; abaikan aset statis. */
export async function deleteGalleryFiles(variants: GalleryVariant[]): Promise<void> {
  const dir = uploadDir()
  const names = new Set<string>()
  for (const item of variants) {
    for (const url of [item.avif, item.webp]) {
      if (isUploadFile(url)) names.add(basename(url))
    }
  }
  await Promise.all(
    [...names].map((file) => unlink(join(dir, file)).catch(() => undefined)),
  )
}
