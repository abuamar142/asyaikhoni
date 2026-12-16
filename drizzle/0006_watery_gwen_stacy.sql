CREATE TABLE "galeris" (
	"id" text PRIMARY KEY NOT NULL,
	"caption" text NOT NULL,
	"kategori" text DEFAULT 'Kegiatan' NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"varian" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"tampil" boolean DEFAULT true NOT NULL,
	"tampil_beranda" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_galeris_publik" ON "galeris" USING btree ("urutan","created_at") WHERE "galeris"."tampil" = true;--> statement-breakpoint
CREATE INDEX "idx_galeris_admin" ON "galeris" USING btree ("urutan","created_at");--> statement-breakpoint
INSERT INTO "galeris" ("id", "caption", "kategori", "alt", "width", "height", "varian", "urutan", "tampil", "tampil_beranda") VALUES
	('gedung-pondok', 'Gedung pondok', 'Gedung', 'Gedung dua lantai PPTQ Asy-Syaikhoni dengan banner pondok di balkon atas', 1600, 1200, '[{"lebar":640,"avif":"/galeri/gedung-pondok-640.avif","webp":"/galeri/gedung-pondok-640.webp"},{"lebar":1024,"avif":"/galeri/gedung-pondok-1024.avif","webp":"/galeri/gedung-pondok-1024.webp"},{"lebar":1600,"avif":"/galeri/gedung-pondok-1600.avif","webp":"/galeri/gedung-pondok-1600.webp"}]'::jsonb, 1, true, false),
	('majelis-hadrah', 'Majelis hadrah', 'Kegiatan', 'Suasana majelis hadrah dan rebana di ruang berkarpet hijau', 1600, 1200, '[{"lebar":640,"avif":"/galeri/majelis-hadrah-640.avif","webp":"/galeri/majelis-hadrah-640.webp"},{"lebar":1024,"avif":"/galeri/majelis-hadrah-1024.avif","webp":"/galeri/majelis-hadrah-1024.webp"},{"lebar":1600,"avif":"/galeri/majelis-hadrah-1600.avif","webp":"/galeri/majelis-hadrah-1600.webp"}]'::jsonb, 2, true, true),
	('makan-bersama', 'Makan bersama', 'Kegiatan', 'Santri makan bersama lesehan di atas daun pisang', 1600, 2133, '[{"lebar":640,"avif":"/galeri/makan-bersama-640.avif","webp":"/galeri/makan-bersama-640.webp"},{"lebar":1024,"avif":"/galeri/makan-bersama-1024.avif","webp":"/galeri/makan-bersama-1024.webp"},{"lebar":1600,"avif":"/galeri/makan-bersama-1600.avif","webp":"/galeri/makan-bersama-1600.webp"}]'::jsonb, 3, true, true),
	('karpet-mushola', 'Karpet mushola', 'Detail', 'Karpet mushola hijau bermotif kubah', 1600, 1200, '[{"lebar":640,"avif":"/galeri/karpet-mushola-640.avif","webp":"/galeri/karpet-mushola-640.webp"},{"lebar":1024,"avif":"/galeri/karpet-mushola-1024.avif","webp":"/galeri/karpet-mushola-1024.webp"},{"lebar":1600,"avif":"/galeri/karpet-mushola-1600.avif","webp":"/galeri/karpet-mushola-1600.webp"}]'::jsonb, 4, true, false),
	('mushaf-saku', 'Mushaf saku', 'Detail', 'Mushaf saku terbuka dipegang di depan', 1600, 900, '[{"lebar":640,"avif":"/galeri/mushaf-saku-640.avif","webp":"/galeri/mushaf-saku-640.webp"},{"lebar":1024,"avif":"/galeri/mushaf-saku-1024.avif","webp":"/galeri/mushaf-saku-1024.webp"},{"lebar":1600,"avif":"/galeri/mushaf-saku-1600.avif","webp":"/galeri/mushaf-saku-1600.webp"}]'::jsonb, 5, true, false),
	('mushola', 'Mushola pondok', 'Fasilitas', 'Mushola PPTQ Asy-Syaikhoni beratap bertingkat dengan menara besi di bawah langit senja', 1280, 600, '[{"lebar":640,"avif":"/galeri/mushola-640.avif","webp":"/galeri/mushola-640.webp"},{"lebar":1024,"avif":"/galeri/mushola-1024.avif","webp":"/galeri/mushola-1024.webp"},{"lebar":1280,"avif":"/galeri/mushola-1280.avif","webp":"/galeri/mushola-1280.webp"}]'::jsonb, 6, true, true),
	('asrama', 'Lorong asrama', 'Fasilitas', 'Lorong dan tangga asrama santri dengan pemandangan hijau di luar', 1280, 720, '[{"lebar":640,"avif":"/galeri/asrama-640.avif","webp":"/galeri/asrama-640.webp"},{"lebar":1024,"avif":"/galeri/asrama-1024.avif","webp":"/galeri/asrama-1024.webp"},{"lebar":1280,"avif":"/galeri/asrama-1280.avif","webp":"/galeri/asrama-1280.webp"}]'::jsonb, 7, true, true);