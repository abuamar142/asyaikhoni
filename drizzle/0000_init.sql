CREATE TABLE "amalans" (
	"id" text PRIMARY KEY NOT NULL,
	"judul" text NOT NULL,
	"slug" text NOT NULL,
	"ringkasan" text DEFAULT '' NOT NULL,
	"kategori" text DEFAULT '' NOT NULL,
	"kategori_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ikon_url" text DEFAULT '' NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"content_version" integer DEFAULT 1 NOT NULL,
	"lyrics" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kategoris" (
	"id" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"slug" text NOT NULL,
	"deskripsi" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "santris" (
	"id" text PRIMARY KEY NOT NULL,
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
	"tahun_masuk" smallint,
	"aktif" boolean DEFAULT true NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "santris_nik_unique" UNIQUE("nik")
);
--> statement-breakpoint
CREATE TABLE "share_bundles" (
	"id" text PRIMARY KEY NOT NULL,
	"public_share_id" text NOT NULL,
	"title" text DEFAULT 'Koleksi Amalan' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "amalans_slug_key" ON "amalans" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_amalans_public" ON "amalans" USING btree ("aktif","deleted_at");--> statement-breakpoint
CREATE INDEX "idx_amalans_urutan" ON "amalans" USING btree ("urutan","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "kategoris_slug_key" ON "kategoris" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_kategoris_nama" ON "kategoris" USING btree ("nama");--> statement-breakpoint
CREATE INDEX "idx_santris_list" ON "santris" USING btree ("program","aktif","nama");--> statement-breakpoint
CREATE INDEX "idx_santris_deleted" ON "santris" USING btree ("deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "share_bundles_public_id_key" ON "share_bundles" USING btree ("public_share_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");