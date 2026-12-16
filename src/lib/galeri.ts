import type { GaleriFoto, GaleriKategori, GaleriVarian } from './types'

export const GALERI_KATEGORI: readonly GaleriKategori[] = [
  'Gedung',
  'Fasilitas',
  'Kegiatan',
  'Detail',
]

export const GALERI_MAKS_BYTES = 5 * 1024 * 1024

export const GALERI_MIME = [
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
export function rencanaVarian(lebar: number): number[] {
  if (!Number.isInteger(lebar) || lebar < 1) return []
  const hasil = new Set<number>()
  for (const width of [640, 1024, 1600]) {
    if (width < lebar) hasil.add(width)
  }
  hasil.add(Math.min(lebar, 1600))
  return [...hasil].sort((a, b) => a - b)
}

/** Validasi ringan file sebelum diproses sharp. Null berarti lolos. */
export function validasiFileGaleri(file: { type: string; size: number }): string | null {
  if (!(GALERI_MIME as readonly string[]).includes(file.type)) {
    return 'Tipe file harus JPEG, PNG, WebP, atau AVIF.'
  }
  if (file.size <= 0) return 'File kosong.'
  if (file.size > GALERI_MAKS_BYTES) return 'Ukuran foto maksimal 5 MB.'
  return null
}

export function galeriSrcSet(
  varian: GaleriVarian[],
  format: 'avif' | 'webp',
): string {
  return varian.map((item) => `${item[format]} ${item.lebar}w`).join(', ')
}

/** Pilih varian sumber cadangan: yang terbesar sebelum 1600, atau terakhir. */
export function fallbackGaleri(foto: Pick<GaleriFoto, 'varian'>): GaleriVarian | undefined {
  if (foto.varian.length === 0) return undefined
  return foto.varian[Math.min(1, foto.varian.length - 1)] ?? foto.varian[0]
}
