ALTER TABLE "ranked_profiles" ADD COLUMN "username" TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX "ranked_profiles_username" ON "ranked_profiles" ("username");
