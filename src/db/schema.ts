import { sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

import type { GalleryCategory, GalleryVariant } from '../lib/types'

export type LyricRow = {
  id?: string
  arab: string
  latin: string | null
}

export type Program = 'pptq' | 'tpq'
export type Gender = 'M' | 'F'

/** Pengelompokan amalan. */
export const categories = pgTable(
  'categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('categories_slug_key').on(t.slug),
    index('idx_categories_name').on(t.name),
  ],
)

/** Satu entri katalog: doa/wirid beserta liriknya. */
export const practices = pgTable(
  'practices',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    summary: text('summary').notNull().default(''),
    category: text('category').notNull().default(''),
    categoryIds: jsonb('category_ids').$type<string[]>().notNull().default([]),
    iconUrl: text('icon_url').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    contentVersion: integer('content_version').notNull().default(1),
    lyrics: jsonb('lyrics').$type<LyricRow[]>().notNull().default([]),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('practices_slug_key').on(t.slug),
    index('idx_practices_public').on(t.active, t.deletedAt),
    index('idx_practices_sort_order').on(t.sortOrder, t.createdAt),
    index('idx_practices_category').using('gin', t.categoryIds),
  ],
)

type ShareItem = {
  practice_id: string
  title: string
  slug: string
  lyrics: LyricRow[]
  folder_path: string | null
  sort_order: number
  version_at_share: number
}

/** Link koleksi permanen; lirik dibekukan saat share dibuat. */
export const shareBundles = pgTable(
  'share_bundles',
  {
    id: text('id').primaryKey(),
    publicShareId: text('public_share_id').notNull(),
    title: text('title').notNull().default('Koleksi Amalan'),
    description: text('description').notNull().default(''),
    items: jsonb('items').$type<ShareItem[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('share_bundles_public_id_key').on(t.publicShareId)],
)

/**
 * Data santri. NIK dan nomor HP adalah data pribadi: tidak pernah dirender di
 * halaman publik dan hanya dibaca lewat server function yang sudah lolos
 * `requireAdminSession()`.
 *
 * Kolom orang tua sengaja datar (bukan tabel relasi) karena formulir admin
 * generik tidak bisa merender relasi; duplikasi untuk kakak-adik diterima.
 */
export const students = pgTable(
  'students',
  {
    id: text('id').primaryKey(),
    program: text('program').$type<Program>().notNull(),
    name: text('name').notNull(),
    nik: text('nik').unique(),
    birthPlace: text('birth_place').notNull().default(''),
    birthDate: text('birth_date'),
    gender: text('gender').$type<Gender>(),
    fatherName: text('father_name').notNull().default(''),
    fatherStatus: text('father_status').notNull().default(''),
    motherName: text('mother_name').notNull().default(''),
    motherStatus: text('mother_status').notNull().default(''),
    phone: text('phone').notNull().default(''),
    entryYear: smallint('entry_year'),
    active: boolean('active').notNull().default(true),
    hideFromPublic: boolean('hide_from_public').notNull().default(false),
    notes: text('notes').notNull().default(''),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_students_list').on(t.program, t.active, t.name),
    index('idx_students_deleted').on(t.deletedAt),
    index('idx_students_admin')
      .on(t.program, t.name)
      .where(sql`${t.deletedAt} is null`),
    index('idx_students_public')
      .on(t.name, t.id)
      .where(sql`${t.deletedAt} is null and ${t.hideFromPublic} = false`),
    index('idx_students_kiosk')
      .on(t.name)
      .where(sql`${t.active} and ${t.deletedAt} is null`),
    index('idx_students_name_trgm').using('gin', sql`${t.name} gin_trgm_ops`),
  ],
)

/**
 * Setoran hafalan yang diisi santri lewat kiosk admin. Satu baris adalah satu
 * deklarasi rentang ayat; tidak ada penilaian atau verifikasi di sini.
 */
export const submissions = pgTable(
  'submissions',
  {
    id: text('id').primaryKey(),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    surah: smallint('surah').notNull(),
    surahName: text('surah_name').notNull(),
    verseFrom: smallint('verse_from').notNull(),
    surahTo: smallint('surah_to').notNull(),
    surahToName: text('surah_to_name').notNull(),
    verseTo: smallint('verse_to').notNull(),
    recordedBy: text('recorded_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_submissions_student').on(t.studentId, t.createdAt),
    index('idx_submissions_created').on(t.createdAt),
    index('idx_submissions_surah').on(t.surah, t.createdAt),
    index('idx_submissions_surah_to').on(t.surahTo, t.createdAt),
  ],
)

/**
 * Pengaturan global situs. Nilai disimpan sebagai JSON bertipe supaya
 * penambahan setting baru tidak selalu menuntut migrasi kolom.
 */
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Foto galeri publik. File gambar dan varian responsifnya disimpan di disk
 * (static `public/galeri` untuk foto bawaan, `UPLOAD_DIR` untuk unggahan
 * admin); baris ini menyimpan metadata dan urutan tampilnya.
 */
export const galleries = pgTable(
  'galleries',
  {
    id: text('id').primaryKey(),
    caption: text('caption').notNull(),
    category: text('category').$type<GalleryCategory>().notNull().default('Activity'),
    alt: text('alt').notNull().default(''),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    variants: jsonb('variants').$type<GalleryVariant[]>().notNull().default([]),
    sortOrder: integer('sort_order').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    showOnHome: boolean('show_on_home').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_galleries_public').on(t.sortOrder, t.createdAt).where(sql`${t.visible} = true`),
    index('idx_galleries_admin').on(t.sortOrder, t.createdAt),
  ],
)

export type RegistrationStatus = 'pending' | 'approved' | 'rejected'

/**
 * Pendaftaran santri dari form publik. Tabel terpisah dari `students` supaya
 * endpoint publik tidak pernah menulis ke data admin, dan supaya setiap
 * pendaftaran punya jejak tinjauan (status, kode, peninjau).
 */
export const studentRegistrations = pgTable(
  'student_registrations',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    program: text('program').$type<Program>().notNull(),
    name: text('name').notNull(),
    nik: text('nik'),
    birthPlace: text('birth_place').notNull().default(''),
    birthDate: text('birth_date'),
    gender: text('gender').$type<Gender>(),
    fatherName: text('father_name').notNull().default(''),
    fatherStatus: text('father_status').notNull().default(''),
    motherName: text('mother_name').notNull().default(''),
    motherStatus: text('mother_status').notNull().default(''),
    phone: text('phone').notNull().default(''),
    notes: text('notes').notNull().default(''),
    status: text('status').$type<RegistrationStatus>().notNull().default('pending'),
    adminNotes: text('admin_notes').notNull().default(''),
    studentId: text('student_id').references(() => students.id),
    reviewedBy: text('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('student_registrations_code_key').on(t.code),
    uniqueIndex('student_registrations_nik_key')
      .on(t.nik)
      .where(sql`${t.nik} is not null and ${t.status} <> 'rejected'`),
    index('idx_student_registrations_status').on(t.status, t.createdAt),
    index('idx_student_registrations_phone').on(t.phone),
  ],
)

export type Practice = typeof practices.$inferSelect
export type Category = typeof categories.$inferSelect
export type Student = typeof students.$inferSelect
export type Submission = typeof submissions.$inferSelect
export type Gallery = typeof galleries.$inferSelect
