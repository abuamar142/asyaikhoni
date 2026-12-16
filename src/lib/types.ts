export type LyricRow = {
  id?: string
  arab: string
  latin: string | null
}

export type Program = 'pptq' | 'tpq'
export type Gender = 'M' | 'F'

export type Category = {
  id: string
  name: string
  slug: string
  description: string
}

export type Practice = {
  id: string
  title: string
  slug: string
  summary: string
  category: string
  categoryIds: string[]
  iconUrl: string
  sortOrder: number
  active: boolean
  contentVersion: number
  lyrics: LyricRow[]
  updatedAt: string
}

/** Baris daftar tanpa lirik; lirik diambil saat menyimpan atau mengedit. */
export type PracticeSummary = Omit<Practice, 'lyrics'> & { lyricCount: number }

export type PracticeDetail = Practice & {
  categories: Category[]
}

export type Student = {
  id: string
  program: Program
  name: string
  nik: string | null
  birthPlace: string
  birthDate: string | null
  gender: Gender | null
  fatherName: string
  fatherStatus: string
  motherName: string
  motherStatus: string
  phone: string
  entryYear: number | null
  active: boolean
  hideFromPublic: boolean
  notes: string
  createdAt: string
  updatedAt: string
}

/** Baris yang boleh dikirim ke halaman publik. Tanpa NIK, HP, atau data orang tua. */
export type PublicStudent = {
  id: string
  name: string
  program: Program
  entryYear: number | null
  active: boolean
}

export type PublicStudentListResult =
  | { enabled: false }
  | {
      enabled: true
      items: PublicStudent[]
      total: number
      page: number
      pageSize: number
    }

/** Detail untuk pencarian NIK; tanpa nomor HP, orang tua, atau catatan admin. */
export type PublicStudentDetail = {
  name: string
  program: Program
  entryYear: number | null
  active: boolean
  gender: Gender | null
  birthPlace: string
  birthDate: string | null
}

export type PublicStudentDetailResult =
  | { enabled: false }
  | { found: false }
  | { found: true; student: PublicStudentDetail }

/** Baris ringan untuk pemilih nama di kiosk; tanpa NIK atau nomor HP. */
export type KioskStudent = {
  id: string
  name: string
  program: Program
  entryYear: number | null
}

export type GalleryCategory = 'Building' | 'Facility' | 'Activity' | 'Detail'

export type GalleryVariant = {
  width: number
  avif: string
  webp: string
}

export type GalleryPhoto = {
  id: string
  caption: string
  category: GalleryCategory
  alt: string
  width: number
  height: number
  variants: GalleryVariant[]
  sortOrder: number
  visible: boolean
  showOnHome: boolean
  createdAt: string
  updatedAt: string
}

export type Submission = {
  id: string
  studentId: string
  studentName: string
  program: Program
  surah: number
  surahName: string
  verseFrom: number
  surahTo: number
  surahToName: string
  verseTo: number
  createdAt: string
}

export type LastSubmission = {
  surah: number
  verseFrom: number
  surahTo: number
  verseTo: number
  createdAt: string
}

export type RegistrationStatus = 'pending' | 'approved' | 'rejected'

export type Registration = {
  id: string
  code: string
  program: Program
  name: string
  nik: string | null
  birthPlace: string
  birthDate: string | null
  gender: Gender | null
  fatherName: string
  fatherStatus: string
  motherName: string
  motherStatus: string
  phone: string
  notes: string
  status: RegistrationStatus
  adminNotes: string
  studentId: string | null
  createdAt: string
  reviewedAt: string | null
}

type ShareItemView = {
  id: string
  practice_id: string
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
