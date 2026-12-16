export type LyricRow = {
  id?: string
  arab: string
  latin: string | null
}

export type Program = 'pptq' | 'tpq'
export type Gender = 'L' | 'P'

export type Kategori = {
  id: string
  nama: string
  slug: string
  deskripsi: string
}

export type Amalan = {
  id: string
  judul: string
  slug: string
  ringkasan: string
  kategori: string
  kategoriIds: string[]
  ikonUrl: string
  urutan: number
  aktif: boolean
  contentVersion: number
  lyrics: LyricRow[]
  updatedAt: string
}

/** Baris daftar tanpa lirik; lirik diambil saat menyimpan atau mengedit. */
export type AmalanSummary = Omit<Amalan, 'lyrics'> & { lyricCount: number }

export type AmalanDetail = Amalan & {
  categories: Kategori[]
}

export type Santri = {
  id: string
  program: Program
  nama: string
  nik: string | null
  tempatLahir: string
  tanggalLahir: string | null
  jenisKelamin: Gender | null
  ayahNama: string
  ayahStatus: string
  ibuNama: string
  ibuStatus: string
  noHp: string
  tahunMasuk: number | null
  aktif: boolean
  sembunyikanPublik: boolean
  catatan: string
  createdAt: string
  updatedAt: string
}

/** Baris yang boleh dikirim ke halaman publik. Tanpa NIK, HP, atau data orang tua. */
export type SantriPublik = {
  id: string
  nama: string
  program: Program
  tahunMasuk: number | null
  aktif: boolean
}

export type SantriPublikResult =
  | { enabled: false }
  | {
      enabled: true
      items: SantriPublik[]
      total: number
      page: number
      pageSize: number
    }

/** Detail untuk pencarian NIK; tanpa nomor HP, orang tua, atau catatan admin. */
export type SantriPublikDetail = {
  nama: string
  program: Program
  tahunMasuk: number | null
  aktif: boolean
  jenisKelamin: Gender | null
  tempatLahir: string
  tanggalLahir: string | null
}

export type SantriPublikDetailResult =
  | { enabled: false }
  | { found: false }
  | { found: true; santri: SantriPublikDetail }

/** Baris ringan untuk pemilih nama di kiosk; tanpa NIK atau nomor HP. */
export type SantriKiosk = {
  id: string
  nama: string
  program: Program
  tahunMasuk: number | null
}

export type GaleriKategori = 'Gedung' | 'Fasilitas' | 'Kegiatan' | 'Detail'

export type GaleriVarian = {
  lebar: number
  avif: string
  webp: string
}

export type GaleriFoto = {
  id: string
  caption: string
  kategori: GaleriKategori
  alt: string
  width: number
  height: number
  varian: GaleriVarian[]
  urutan: number
  tampil: boolean
  tampilBeranda: boolean
  createdAt: string
  updatedAt: string
}

export type Setoran = {
  id: string
  santriId: string
  santriNama: string
  program: Program
  surah: number
  surahNama: string
  ayatDari: number
  surahSampai: number
  surahSampaiNama: string
  ayatSampai: number
  createdAt: string
}

export type SetoranTerakhir = {
  surah: number
  ayatDari: number
  surahSampai: number
  ayatSampai: number
  createdAt: string
}

export type PendaftaranStatus = 'baru' | 'disetujui' | 'ditolak'

export type Pendaftaran = {
  id: string
  kode: string
  program: Program
  nama: string
  nik: string | null
  tempatLahir: string
  tanggalLahir: string | null
  jenisKelamin: Gender | null
  ayahNama: string
  ayahStatus: string
  ibuNama: string
  ibuStatus: string
  noHp: string
  catatan: string
  status: PendaftaranStatus
  catatanAdmin: string
  santriId: string | null
  createdAt: string
  reviewedAt: string | null
}

type ShareItemView = {
  id: string
  amalan_id: string
  title: string
  slug: string
  lyrics: LyricRow[]
  folder_path: string | null
  sort_order: number
  version_at_share: number
}

export type ShareBundleView = {
  id: string
  public_share_id: string
  title: string
  description: string
  items: ShareItemView[]
  created_at: string
}

export type ListResult<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}