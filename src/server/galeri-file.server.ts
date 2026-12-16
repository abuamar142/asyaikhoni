import { mkdir, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'

import sharp from 'sharp'

import { rencanaVarian } from '@/lib/galeri'
import type { GaleriVarian } from '@/lib/types'

function uploadDir(): string {
  return process.env.UPLOAD_DIR ?? './uploads'
}

/** Hanya berkas di folder upload yang boleh dihapus; aset statis tidak. */
function fileUpload(url: string): boolean {
  return url.startsWith('/uploads/') && !url.includes('..')
}

export type HasilProsesFoto = {
  width: number
  height: number
  varian: GaleriVarian[]
}

/**
 * Menghasilkan varian AVIF dan WebP dari satu foto unggahan. Semua varian
 * ditulis ke UPLOAD_DIR (bukan public/galeri) supaya ikut volume produksi.
 * Bila salah satu langkah gagal, berkas yang sudah ditulis dibersihkan.
 */
export async function prosesFotoGaleri(bytes: Uint8Array): Promise<HasilProsesFoto> {
  const meta = await sharp(bytes, { failOn: 'error' }).metadata()
  const diputar = (meta.orientation ?? 1) >= 5
  const width = diputar ? meta.height : meta.width
  const height = diputar ? meta.width : meta.height
  if (!width || !height) throw new Error('Dimensi gambar tidak valid.')
  if (width < 120 || height < 120) throw new Error('Foto terlalu kecil (minimal 120 px).')

  const dir = uploadDir()
  await mkdir(dir, { recursive: true })
  const id = crypto.randomUUID().slice(0, 12)
  const varian: GaleriVarian[] = []
  const ditulis: string[] = []

  try {
    for (const lebar of rencanaVarian(width)) {
      const namaAvif = `galeri-${id}-${lebar}.avif`
      const namaWebp = `galeri-${id}-${lebar}.webp`
      const resized = () =>
        sharp(bytes, { failOn: 'error' })
          .rotate()
          .resize({ width: lebar, withoutEnlargement: true })
      await Promise.all([
        resized().avif({ quality: 52, effort: 4 }).toFile(join(dir, namaAvif)),
        resized().webp({ quality: 78 }).toFile(join(dir, namaWebp)),
      ])
      ditulis.push(namaAvif, namaWebp)
      varian.push({
        lebar,
        avif: `/uploads/${namaAvif}`,
        webp: `/uploads/${namaWebp}`,
      })
    }
    return { width, height, varian }
  } catch (error) {
    await Promise.all(
      ditulis.map((nama) => unlink(join(dir, nama)).catch(() => undefined)),
    )
    throw error
  }
}

/** Hapus semua berkas unggahan milik satu foto; abaikan aset statis. */
export async function hapusFileGaleri(varian: GaleriVarian[]): Promise<void> {
  const dir = uploadDir()
  const nama = new Set<string>()
  for (const item of varian) {
    for (const url of [item.avif, item.webp]) {
      if (fileUpload(url)) nama.add(basename(url))
    }
  }
  await Promise.all(
    [...nama].map((file) => unlink(join(dir, file)).catch(() => undefined)),
  )
}
