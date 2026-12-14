CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "idx_amalans_kategori" ON "amalans" USING gin ("kategori_ids");--> statement-breakpoint
CREATE INDEX "idx_santris_admin" ON "santris" USING btree ("program","nama") WHERE "santris"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_santris_publik" ON "santris" USING btree ("nama","id") WHERE "santris"."deleted_at" is null and "santris"."sembunyikan_publik" = false;--> statement-breakpoint
CREATE INDEX "idx_santris_kiosk" ON "santris" USING btree ("nama") WHERE "santris"."aktif" and "santris"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_santris_nama_trgm" ON "santris" USING gin ("nama" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "idx_setorans_surah" ON "setorans" USING btree ("surah","created_at");--> statement-breakpoint
CREATE INDEX "idx_setorans_surah_sampai" ON "setorans" USING btree ("surah_sampai","created_at");