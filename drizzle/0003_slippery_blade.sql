CREATE TABLE "setorans" (
	"id" text PRIMARY KEY NOT NULL,
	"santri_id" text NOT NULL,
	"surah" smallint NOT NULL,
	"surah_nama" text NOT NULL,
	"ayat_dari" smallint NOT NULL,
	"ayat_sampai" smallint NOT NULL,
	"dicatat_oleh" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "setorans" ADD CONSTRAINT "setorans_santri_id_santris_id_fk" FOREIGN KEY ("santri_id") REFERENCES "public"."santris"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_setorans_santri" ON "setorans" USING btree ("santri_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_setorans_created" ON "setorans" USING btree ("created_at");