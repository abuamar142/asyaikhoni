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

import type { GaleriKategori, GaleriVarian } from '../lib/types'

export type LyricRow = {
  id?: string
  arab: string
  latin: string | null
}

export type Program = 'pptq' | 'tpq'
export type Gender = 'L' | 'P'

/** Pengelompokan amalan. */
export const kategoris = pgTable(
  'kategoris',
  {
    id: text('id').primaryKey(),
    nama: text('nama').notNull(),
    slug: text('slug').notNull(),
    deskripsi: text('deskripsi').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('kategoris_slug_key').on(t.slug),
    index('idx_kategoris_nama').on(t.nama),
  ],
)

/** Satu entri katalog: doa/wirid beserta liriknya. */
export const amalans = pgTable(
  'amalans',
  {
    id: text('id').primaryKey(),
    judul: text('judul').notNull(),
    slug: text('slug').notNull(),
    ringkasan: text('ringkasan').notNull().default(''),
    kategori: text('kategori').notNull().default(''),
    kategoriIds: jsonb('kategori_ids').$type<string[]>().notNull().default([]),
    ikonUrl: text('ikon_url').notNull().default(''),
    urutan: integer('urutan').notNull().default(0),
    aktif: boolean('aktif').notNull().default(true),
    contentVersion: integer('content_version').notNull().default(1),
    lyrics: jsonb('lyrics').$type<LyricRow[]>().notNull().default([]),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('amalans_slug_key').on(t.slug),
    index('idx_amalans_public').on(t.aktif, t.deletedAt),
    index('idx_amalans_urutan').on(t.urutan, t.createdAt),
    index('idx_amalans_kategori').using('gin', t.kategoriIds),
  ],
)

type ShareItem = {
  amalan_id: string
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
 * `requireAdmin()`.
 *
 * Kolom orang tua sengaja datar (bukan tabel relasi) karena formulir admin
 * generik tidak bisa merender relasi; duplikasi untuk kakak-adik diterima.
 */
export const santris = pgTable(
  'santris',
  {
    id: text('id').primaryKey(),
    program: text('program').$type<Program>().notNull(),
    nama: text('nama').notNull(),
    nik: text('nik').unique(),
    tempatLahir: text('tempat_lahir').notNull().default(''),
    tanggalLahir: text('tanggal_lahir'),
    jenisKelamin: text('jenis_kelamin').$type<Gender>(),
    ayahNama: text('ayah_nama').notNull().default(''),
    ayahStatus: text('ayah_status').notNull().default(''),
    ibuNama: text('ibu_nama').notNull().default(''),
    ibuStatus: text('ibu_status').notNull().default(''),
    noHp: text('no_hp').notNull().default(''),
    tahunMasuk: smallint('tahun_masuk'),
    aktif: boolean('aktif').notNull().default(true),
    sembunyikanPublik: boolean('sembunyikan_publik').notNull().default(false),
    catatan: text('catatan').notNull().default(''),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_santris_list').on(t.program, t.aktif, t.nama),
    index('idx_santris_deleted').on(t.deletedAt),
    index('idx_santris_admin')
      .on(t.program, t.nama)
      .where(sql`${t.deletedAt} is null`),
    index('idx_santris_publik')
      .on(t.nama, t.id)
      .where(sql`${t.deletedAt} is null and ${t.sembunyikanPublik} = false`),
    index('idx_santris_kiosk')
      .on(t.nama)
      .where(sql`${t.aktif} and ${t.deletedAt} is null`),
    index('idx_santris_nama_trgm').using('gin', sql`${t.nama} gin_trgm_ops`),
  ],
)

/**
 * Setoran hafalan yang diisi santri lewat kiosk admin. Satu baris adalah satu
 * deklarasi rentang ayat; tidak ada penilaian atau verifikasi di sini.
 */
export const setorans = pgTable(
  'setorans',
  {
    id: text('id').primaryKey(),
    santriId: text('santri_id')
      .notNull()
      .references(() => santris.id),
    surah: smallint('surah').notNull(),
    surahNama: text('surah_nama').notNull(),
    ayatDari: smallint('ayat_dari').notNull(),
    surahSampai: smallint('surah_sampai').notNull(),
    surahSampaiNama: text('surah_sampai_nama').notNull(),
    ayatSampai: smallint('ayat_sampai').notNull(),
    dicatatOleh: text('dicatat_oleh'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_setorans_santri').on(t.santriId, t.createdAt),
    index('idx_setorans_created').on(t.createdAt),
    index('idx_setorans_surah').on(t.surah, t.createdAt),
    index('idx_setorans_surah_sampai').on(t.surahSampai, t.createdAt),
  ],
)

/**
 * Pengaturan global situs. Nilai disimpan sebagai JSON bertipe supaya
 * penambahan setting baru tidak selalu menuntut migrasi kolom.
 */
export const pengaturan = pgTable('pengaturan', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Foto galeri publik. File gambar dan varian responsifnya disimpan di disk
 * (static `public/galeri` untuk foto bawaan, `UPLOAD_DIR` untuk unggahan
 * admin); baris ini menyimpan metadata dan urutan tampilnya.
 */
export const galeris = pgTable(
  'galeris',
  {
    id: text('id').primaryKey(),
    caption: text('caption').notNull(),
    kategori: text('kategori').$type<GaleriKategori>().notNull().default('Kegiatan'),
    alt: text('alt').notNull().default(''),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    varian: jsonb('varian').$type<GaleriVarian[]>().notNull().default([]),
    urutan: integer('urutan').notNull().default(0),
    tampil: boolean('tampil').notNull().default(true),
    tampilBeranda: boolean('tampil_beranda').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_galeris_publik').on(t.urutan, t.createdAt).where(sql`${t.tampil} = true`),
    index('idx_galeris_admin').on(t.urutan, t.createdAt),
  ],
)

export type PendaftaranStatus = 'baru' | 'disetujui' | 'ditolak'

/**
 * Pendaftaran santri dari form publik. Tabel terpisah dari `santris` supaya
 * endpoint publik tidak pernah menulis ke data admin, dan supaya setiap
 * pendaftaran punya jejak tinjauan (status, kode, peninjau).
 */
export const pendaftaranSantri = pgTable(
  'pendaftaran_santri',
  {
    id: text('id').primaryKey(),
    kode: text('kode').notNull(),
    program: text('program').$type<Program>().notNull(),
    nama: text('nama').notNull(),
    nik: text('nik'),
    tempatLahir: text('tempat_lahir').notNull().default(''),
    tanggalLahir: text('tanggal_lahir'),
    jenisKelamin: text('jenis_kelamin').$type<Gender>(),
    ayahNama: text('ayah_nama').notNull().default(''),
    ayahStatus: text('ayah_status').notNull().default(''),
    ibuNama: text('ibu_nama').notNull().default(''),
    ibuStatus: text('ibu_status').notNull().default(''),
    noHp: text('no_hp').notNull().default(''),
    catatan: text('catatan').notNull().default(''),
    status: text('status').$type<PendaftaranStatus>().notNull().default('baru'),
    catatanAdmin: text('catatan_admin').notNull().default(''),
    santriId: text('santri_id').references(() => santris.id),
    reviewedBy: text('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('pendaftaran_santri_kode_key').on(t.kode),
    uniqueIndex('pendaftaran_santri_nik_key')
      .on(t.nik)
      .where(sql`${t.nik} is not null and ${t.status} <> 'ditolak'`),
    index('idx_pendaftaran_status').on(t.status, t.createdAt),
    index('idx_pendaftaran_hp').on(t.noHp),
  ],
)

export type Amalan = typeof amalans.$inferSelect
export type Kategori = typeof kategoris.$inferSelect
export type Santri = typeof santris.$inferSelect
export type Setoran = typeof setorans.$inferSelect
export type Galeri = typeof galeris.$inferSelect