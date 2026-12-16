ALTER TABLE "kategoris" RENAME TO "categories";--> statement-breakpoint
ALTER TABLE "amalans" RENAME TO "practices";--> statement-breakpoint
ALTER TABLE "santris" RENAME TO "students";--> statement-breakpoint
ALTER TABLE "setorans" RENAME TO "submissions";--> statement-breakpoint
ALTER TABLE "pengaturan" RENAME TO "settings";--> statement-breakpoint
ALTER TABLE "galeris" RENAME TO "galleries";--> statement-breakpoint
ALTER TABLE "pendaftaran_santri" RENAME TO "student_registrations";--> statement-breakpoint
ALTER TABLE "categories" RENAME COLUMN "nama" TO "name";--> statement-breakpoint
ALTER TABLE "categories" RENAME COLUMN "deskripsi" TO "description";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "judul" TO "title";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "ringkasan" TO "summary";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "kategori" TO "category";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "kategori_ids" TO "category_ids";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "ikon_url" TO "icon_url";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "urutan" TO "sort_order";--> statement-breakpoint
ALTER TABLE "practices" RENAME COLUMN "aktif" TO "active";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "nama" TO "name";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "tempat_lahir" TO "birth_place";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "tanggal_lahir" TO "birth_date";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "jenis_kelamin" TO "gender";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "ayah_nama" TO "father_name";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "ayah_status" TO "father_status";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "ibu_nama" TO "mother_name";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "ibu_status" TO "mother_status";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "no_hp" TO "phone";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "tahun_masuk" TO "entry_year";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "aktif" TO "active";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "sembunyikan_publik" TO "hide_from_public";--> statement-breakpoint
ALTER TABLE "students" RENAME COLUMN "catatan" TO "notes";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "santri_id" TO "student_id";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "surah_nama" TO "surah_name";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "ayat_dari" TO "verse_from";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "surah_sampai" TO "surah_to";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "surah_sampai_nama" TO "surah_to_name";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "ayat_sampai" TO "verse_to";--> statement-breakpoint
ALTER TABLE "submissions" RENAME COLUMN "dicatat_oleh" TO "recorded_by";--> statement-breakpoint
ALTER TABLE "galleries" RENAME COLUMN "kategori" TO "category";--> statement-breakpoint
ALTER TABLE "galleries" RENAME COLUMN "varian" TO "variants";--> statement-breakpoint
ALTER TABLE "galleries" RENAME COLUMN "urutan" TO "sort_order";--> statement-breakpoint
ALTER TABLE "galleries" RENAME COLUMN "tampil" TO "visible";--> statement-breakpoint
ALTER TABLE "galleries" RENAME COLUMN "tampil_beranda" TO "show_on_home";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "kode" TO "code";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "nama" TO "name";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "tempat_lahir" TO "birth_place";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "tanggal_lahir" TO "birth_date";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "jenis_kelamin" TO "gender";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "ayah_nama" TO "father_name";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "ayah_status" TO "father_status";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "ibu_nama" TO "mother_name";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "ibu_status" TO "mother_status";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "no_hp" TO "phone";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "catatan" TO "notes";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "catatan_admin" TO "admin_notes";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME COLUMN "santri_id" TO "student_id";--> statement-breakpoint
DROP INDEX IF EXISTS "pendaftaran_santri_nik_key";--> statement-breakpoint
UPDATE "students" SET "gender" = CASE "gender" WHEN 'L' THEN 'M' WHEN 'P' THEN 'F' ELSE "gender" END WHERE "gender" IN ('L', 'P');--> statement-breakpoint
UPDATE "student_registrations" SET "gender" = CASE "gender" WHEN 'L' THEN 'M' WHEN 'P' THEN 'F' ELSE "gender" END WHERE "gender" IN ('L', 'P');--> statement-breakpoint
UPDATE "student_registrations" SET "status" = CASE "status" WHEN 'baru' THEN 'pending' WHEN 'disetujui' THEN 'approved' WHEN 'ditolak' THEN 'rejected' ELSE "status" END WHERE "status" IN ('baru', 'disetujui', 'ditolak');--> statement-breakpoint
ALTER TABLE "student_registrations" ALTER COLUMN "status" SET DEFAULT 'pending';--> statement-breakpoint
UPDATE "galleries" SET "category" = CASE "category" WHEN 'Gedung' THEN 'Building' WHEN 'Fasilitas' THEN 'Facility' WHEN 'Kegiatan' THEN 'Activity' WHEN 'Detail' THEN 'Detail' ELSE "category" END WHERE "category" IN ('Gedung', 'Fasilitas', 'Kegiatan', 'Detail');--> statement-breakpoint
ALTER TABLE "galleries" ALTER COLUMN "category" SET DEFAULT 'Activity';--> statement-breakpoint
UPDATE "galleries"
SET "variants" = (
  SELECT COALESCE(jsonb_agg(
    CASE WHEN variant ? 'lebar'
      THEN (variant - 'lebar') || jsonb_build_object('width', variant->'lebar')
      ELSE variant
    END
  ), '[]'::jsonb)
  FROM jsonb_array_elements("variants") AS variant
)
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements("variants") AS variant WHERE variant ? 'lebar'
);--> statement-breakpoint
UPDATE "share_bundles"
SET "items" = (
  SELECT COALESCE(jsonb_agg(
    CASE WHEN item ? 'amalan_id'
      THEN (item - 'amalan_id') || jsonb_build_object('practice_id', item->'amalan_id')
      ELSE item
    END
  ), '[]'::jsonb)
  FROM jsonb_array_elements("items") AS item
)
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements("items") AS item WHERE item ? 'amalan_id'
);--> statement-breakpoint
UPDATE "settings" SET "key" = 'public_students' WHERE "key" = 'santri_publik';--> statement-breakpoint
ALTER TABLE "categories" RENAME CONSTRAINT "kategoris_pkey" TO "categories_pkey";--> statement-breakpoint
ALTER TABLE "practices" RENAME CONSTRAINT "amalans_pkey" TO "practices_pkey";--> statement-breakpoint
ALTER TABLE "students" RENAME CONSTRAINT "santris_pkey" TO "students_pkey";--> statement-breakpoint
ALTER TABLE "submissions" RENAME CONSTRAINT "setorans_pkey" TO "submissions_pkey";--> statement-breakpoint
ALTER TABLE "settings" RENAME CONSTRAINT "pengaturan_pkey" TO "settings_pkey";--> statement-breakpoint
ALTER TABLE "galleries" RENAME CONSTRAINT "galeris_pkey" TO "galleries_pkey";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME CONSTRAINT "pendaftaran_santri_pkey" TO "student_registrations_pkey";--> statement-breakpoint
ALTER TABLE "students" RENAME CONSTRAINT "santris_nik_unique" TO "students_nik_unique";--> statement-breakpoint
ALTER TABLE "student_registrations" RENAME CONSTRAINT "pendaftaran_santri_santri_id_santris_id_fk" TO "student_registrations_student_id_students_id_fk";--> statement-breakpoint
ALTER TABLE "submissions" RENAME CONSTRAINT "setorans_santri_id_santris_id_fk" TO "submissions_student_id_students_id_fk";--> statement-breakpoint
ALTER INDEX "kategoris_slug_key" RENAME TO "categories_slug_key";--> statement-breakpoint
ALTER INDEX "idx_kategoris_nama" RENAME TO "idx_categories_name";--> statement-breakpoint
ALTER INDEX "amalans_slug_key" RENAME TO "practices_slug_key";--> statement-breakpoint
ALTER INDEX "idx_amalans_public" RENAME TO "idx_practices_public";--> statement-breakpoint
ALTER INDEX "idx_amalans_urutan" RENAME TO "idx_practices_sort_order";--> statement-breakpoint
ALTER INDEX "idx_amalans_kategori" RENAME TO "idx_practices_category";--> statement-breakpoint
ALTER INDEX "idx_santris_list" RENAME TO "idx_students_list";--> statement-breakpoint
ALTER INDEX "idx_santris_deleted" RENAME TO "idx_students_deleted";--> statement-breakpoint
ALTER INDEX "idx_santris_admin" RENAME TO "idx_students_admin";--> statement-breakpoint
ALTER INDEX "idx_santris_publik" RENAME TO "idx_students_public";--> statement-breakpoint
ALTER INDEX "idx_santris_kiosk" RENAME TO "idx_students_kiosk";--> statement-breakpoint
ALTER INDEX "idx_santris_nama_trgm" RENAME TO "idx_students_name_trgm";--> statement-breakpoint
ALTER INDEX "idx_setorans_santri" RENAME TO "idx_submissions_student";--> statement-breakpoint
ALTER INDEX "idx_setorans_created" RENAME TO "idx_submissions_created";--> statement-breakpoint
ALTER INDEX "idx_setorans_surah" RENAME TO "idx_submissions_surah";--> statement-breakpoint
ALTER INDEX "idx_setorans_surah_sampai" RENAME TO "idx_submissions_surah_to";--> statement-breakpoint
ALTER INDEX "idx_galeris_publik" RENAME TO "idx_galleries_public";--> statement-breakpoint
ALTER INDEX "idx_galeris_admin" RENAME TO "idx_galleries_admin";--> statement-breakpoint
ALTER INDEX "pendaftaran_santri_kode_key" RENAME TO "student_registrations_code_key";--> statement-breakpoint
ALTER INDEX "idx_pendaftaran_status" RENAME TO "idx_student_registrations_status";--> statement-breakpoint
ALTER INDEX "idx_pendaftaran_hp" RENAME TO "idx_student_registrations_phone";--> statement-breakpoint
CREATE UNIQUE INDEX "student_registrations_nik_key" ON "student_registrations" USING btree ("nik") WHERE "student_registrations"."nik" is not null and "student_registrations"."status" <> 'rejected';
