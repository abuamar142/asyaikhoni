CREATE TABLE "pendaftaran_santri" (
	"id" text PRIMARY KEY NOT NULL,
	"kode" text NOT NULL,
	"program" text NOT NULL,
	"nama" text NOT NULL,
	"nik" text,
	"tempat_lahir" text DEFAULT '' NOT NULL,
	"tanggal_lahir" text,
	"jenis_kelamin" text,
	"ayah_nama" text DEFAULT '' NOT NULL,
	"ayah_status" text DEFAULT '' NOT NULL,
	"ibu_nama" text DEFAULT '' NOT NULL,
	"ibu_status" text DEFAULT '' NOT NULL,
	"no_hp" text DEFAULT '' NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'baru' NOT NULL,
	"catatan_admin" text DEFAULT '' NOT NULL,
	"santri_id" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pendaftaran_santri" ADD CONSTRAINT "pendaftaran_santri_santri_id_santris_id_fk" FOREIGN KEY ("santri_id") REFERENCES "public"."santris"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pendaftaran_santri_kode_key" ON "pendaftaran_santri" USING btree ("kode");--> statement-breakpoint
CREATE UNIQUE INDEX "pendaftaran_santri_nik_key" ON "pendaftaran_santri" USING btree ("nik") WHERE "pendaftaran_santri"."nik" is not null and "pendaftaran_santri"."status" <> 'ditolak';--> statement-breakpoint
CREATE INDEX "idx_pendaftaran_status" ON "pendaftaran_santri" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_pendaftaran_hp" ON "pendaftaran_santri" USING btree ("no_hp");