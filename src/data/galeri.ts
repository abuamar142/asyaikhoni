export type GaleriKategori = 'Gedung' | 'Fasilitas' | 'Kegiatan' | 'Detail'
export type GaleriFormat = 'avif' | 'webp'

export interface GaleriFoto {
  slug: string
  caption: string
  kategori: GaleriKategori
  alt: string
  width: number
  height: number
  variants: readonly [number, ...number[]]
  featured?: boolean
}

export const galeri: readonly GaleriFoto[] = [
  {
    slug: 'gedung-pondok',
    caption: 'Gedung pondok',
    kategori: 'Gedung',
    alt: 'Gedung dua lantai PPTQ Asy-Syaikhoni dengan banner pondok di balkon atas',
    width: 1600,
    height: 1200,
    variants: [640, 1024, 1600],
  },
  {
    slug: 'majelis-hadrah',
    caption: 'Majelis hadrah',
    kategori: 'Kegiatan',
    alt: 'Suasana majelis hadrah dan rebana di ruang berkarpet hijau',
    width: 1600,
    height: 1200,
    variants: [640, 1024, 1600],
    featured: true,
  },
  {
    slug: 'makan-bersama',
    caption: 'Makan bersama',
    kategori: 'Kegiatan',
    alt: 'Santri makan bersama lesehan di atas daun pisang',
    width: 1600,
    height: 2133,
    variants: [640, 1024, 1600],
    featured: true,
  },
  {
    slug: 'karpet-mushola',
    caption: 'Karpet mushola',
    kategori: 'Detail',
    alt: 'Karpet mushola hijau bermotif kubah',
    width: 1600,
    height: 1200,
    variants: [640, 1024, 1600],
  },
  {
    slug: 'mushaf-saku',
    caption: 'Mushaf saku',
    kategori: 'Detail',
    alt: 'Mushaf saku terbuka dipegang di depan',
    width: 1600,
    height: 900,
    variants: [640, 1024, 1600],
  },
  {
    slug: 'mushola',
    caption: 'Mushola pondok',
    kategori: 'Fasilitas',
    alt: 'Mushola PPTQ Asy-Syaikhoni beratap bertingkat dengan menara besi di bawah langit senja',
    width: 1280,
    height: 600,
    variants: [640, 1024, 1280],
    featured: true,
  },
  {
    slug: 'asrama',
    caption: 'Lorong asrama',
    kategori: 'Fasilitas',
    alt: 'Lorong dan tangga asrama santri dengan pemandangan hijau di luar',
    width: 1280,
    height: 720,
    variants: [640, 1024, 1280],
    featured: true,
  },
]

const bySlug = new Map(galeri.map((foto) => [foto.slug, foto]))

export function ambilFoto(slug: string): GaleriFoto {
  const foto = bySlug.get(slug)
  if (!foto) throw new Error(`Foto galeri tidak ditemukan: ${slug}`)
  return foto
}

export function galeriSrc(slug: string, width: number, format: GaleriFormat): string {
  return `/galeri/${slug}-${width}.${format}`
}

export function galeriSrcSet(foto: GaleriFoto, format: GaleriFormat): string {
  return foto.variants.map((width) => `${galeriSrc(foto.slug, width, format)} ${width}w`).join(', ')
}

export const galeriTeaser = galeri.filter((foto) => foto.featured)
