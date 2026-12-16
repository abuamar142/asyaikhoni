import { describe, expect, it } from 'vitest'

import {
  fallbackGaleri,
  galeriSrcSet,
  GALERI_MAKS_BYTES,
  rencanaVarian,
  validasiFileGaleri,
} from '../src/lib/galeri'

describe('rencanaVarian', () => {
  it('membuat 640, 1024, dan 1600 untuk foto lebar', () => {
    expect(rencanaVarian(1600)).toEqual([640, 1024, 1600])
    expect(rencanaVarian(4000)).toEqual([640, 1024, 1600])
  })

  it('mempertahankan lebar asli bila di bawah 1600', () => {
    expect(rencanaVarian(1280)).toEqual([640, 1024, 1280])
    expect(rencanaVarian(700)).toEqual([640, 700])
    expect(rencanaVarian(500)).toEqual([500])
  })

  it('menolak lebar tidak valid', () => {
    expect(rencanaVarian(0)).toEqual([])
    expect(rencanaVarian(-10)).toEqual([])
    expect(rencanaVarian(640.5)).toEqual([])
  })
})

describe('validasiFileGaleri', () => {
  it('menerima JPEG, PNG, WebP, dan AVIF di bawah batas', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/avif']) {
      expect(validasiFileGaleri({ type, size: 1024 })).toBeNull()
    }
  })

  it('menolak SVG dan tipe lain', () => {
    expect(validasiFileGaleri({ type: 'image/svg+xml', size: 100 })).toMatch(/JPEG/)
    expect(validasiFileGaleri({ type: 'application/pdf', size: 100 })).toMatch(/JPEG/)
  })

  it('menolak file kosong dan file di atas 5 MB', () => {
    expect(validasiFileGaleri({ type: 'image/jpeg', size: 0 })).toMatch(/kosong/)
    expect(validasiFileGaleri({ type: 'image/jpeg', size: GALERI_MAKS_BYTES + 1 })).toMatch(/5 MB/)
    expect(validasiFileGaleri({ type: 'image/jpeg', size: GALERI_MAKS_BYTES })).toBeNull()
  })
})

describe('helper varian', () => {
  const varian = [
    { lebar: 640, avif: '/uploads/a-640.avif', webp: '/uploads/a-640.webp' },
    { lebar: 1024, avif: '/uploads/a-1024.avif', webp: '/uploads/a-1024.webp' },
  ]

  it('menyusun srcset sesuai format', () => {
    expect(galeriSrcSet(varian, 'avif')).toBe(
      '/uploads/a-640.avif 640w, /uploads/a-1024.avif 1024w',
    )
    expect(galeriSrcSet(varian, 'webp')).toBe(
      '/uploads/a-640.webp 640w, /uploads/a-1024.webp 1024w',
    )
  })

  it('memilih fallback tengah lalu pertama', () => {
    expect(fallbackGaleri({ varian })?.webp).toBe('/uploads/a-1024.webp')
    expect(fallbackGaleri({ varian: [varian[0]!] })?.webp).toBe('/uploads/a-640.webp')
    expect(fallbackGaleri({ varian: [] })).toBeUndefined()
  })
})
