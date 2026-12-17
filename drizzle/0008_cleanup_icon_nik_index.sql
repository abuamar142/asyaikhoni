ALTER TABLE "students" DROP CONSTRAINT "students_nik_unique";--> statement-breakpoint
DROP INDEX "idx_students_list";--> statement-breakpoint
DROP INDEX "idx_students_deleted";--> statement-breakpoint
CREATE UNIQUE INDEX "students_nik_key" ON "students" USING btree ("nik") WHERE "students"."nik" is not null and "students"."deleted_at" is null;--> statement-breakpoint
ALTER TABLE "practices" DROP COLUMN "icon_url";