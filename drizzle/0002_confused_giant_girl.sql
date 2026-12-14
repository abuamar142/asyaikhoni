CREATE TABLE "pengaturan" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "santris" ADD COLUMN "sembunyikan_publik" boolean DEFAULT false NOT NULL;