import { describe, expect, it } from 'vitest'

import {
  fallbackGallery,
  gallerySrcSet,
  GALLERY_MAX_BYTES,
  planVariants,
  unreferencedUploadUrls,
  validateGalleryFile,
} from '../src/lib/gallery'

describe('planVariants', () => {
  it('membuat 640, 1024, dan 1600 untuk foto lebar', () => {
    expect(planVariants(1600)).toEqual([640, 1024, 1600])
    expect(planVariants(4000)).toEqual([640, 1024, 1600])
  })

  it('mempertahankan lebar asli bila di bawah 1600', () => {
    expect(planVariants(1280)).toEqual([640, 1024, 1280])
    expect(planVariants(700)).toEqual([640, 700])
    expect(planVariants(500)).toEqual([500])
  })

  it('menolak lebar tidak valid', () => {
    expect(planVariants(0)).toEqual([])
    expect(planVariants(-10)).toEqual([])
    expect(planVariants(640.5)).toEqual([])
  })
})

describe('validateGalleryFile', () => {
  it('menerima JPEG, PNG, WebP, dan AVIF di bawah batas', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/avif']) {
      expect(validateGalleryFile({ type, size: 1024 })).toBeNull()
    }
  })

  it('menolak SVG dan tipe lain', () => {
    expect(validateGalleryFile({ type: 'image/svg+xml', size: 100 })).toMatch(/JPEG/)
    expect(validateGalleryFile({ type: 'application/pdf', size: 100 })).toMatch(/JPEG/)
  })

  it('menolak file kosong dan file di atas 5 MB', () => {
    expect(validateGalleryFile({ type: 'image/jpeg', size: 0 })).toMatch(/kosong/)
    expect(validateGalleryFile({ type: 'image/jpeg', size: GALLERY_MAX_BYTES + 1 })).toMatch(/5 MB/)
    expect(validateGalleryFile({ type: 'image/jpeg', size: GALLERY_MAX_BYTES })).toBeNull()
  })
})

describe('helper varian', () => {
  const variants = [
    { width: 640, avif: '/uploads/a-640.avif', webp: '/uploads/a-640.webp' },
    { width: 1024, avif: '/uploads/a-1024.avif', webp: '/uploads/a-1024.webp' },
  ]

  it('menyusun srcset sesuai format', () => {
    expect(gallerySrcSet(variants, 'avif')).toBe(
      '/uploads/a-640.avif 640w, /uploads/a-1024.avif 1024w',
    )
    expect(gallerySrcSet(variants, 'webp')).toBe(
      '/uploads/a-640.webp 640w, /uploads/a-1024.webp 1024w',
    )
  })

  it('memilih fallback tengah lalu pertama', () => {
    expect(fallbackGallery({ variants })?.webp).toBe('/uploads/a-1024.webp')
    expect(fallbackGallery({ variants: [variants[0]!] })?.webp).toBe('/uploads/a-640.webp')
    expect(fallbackGallery({ variants: [] })).toBeUndefined()
  })
})

describe('unreferencedUploadUrls', () => {
  it('hanya mengembalikan unggahan yang tidak dipakai baris galeri', () => {
    const saved = [
      { width: 640, avif: '/uploads/saved-640.avif', webp: '/uploads/saved-640.webp' },
    ]
    const candidates = [
      { width: 640, avif: '/uploads/saved-640.avif', webp: '/uploads/saved-640.webp' },
      { width: 640, avif: '/uploads/orphan-640.avif', webp: '/uploads/orphan-640.webp' },
      { width: 640, avif: '/galeri/static.avif', webp: '/galeri/static.webp' },
    ]
    expect(unreferencedUploadUrls(candidates, [{ variants: saved }])).toEqual([
      '/uploads/orphan-640.avif',
      '/uploads/orphan-640.webp',
    ])
    expect(unreferencedUploadUrls(candidates, [])).not.toContain('/galeri/static.avif')
    expect(unreferencedUploadUrls(candidates, [])).not.toContain('/galeri/static.webp')
  })
})
