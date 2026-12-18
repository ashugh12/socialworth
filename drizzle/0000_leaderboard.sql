CREATE TABLE "ranked_profiles" (
  "profile_key" TEXT PRIMARY KEY NOT NULL,
  "url" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "handle" TEXT NOT NULL,
  "worth" REAL NOT NULL,
  "previous_worth" REAL,
  "scope" TEXT NOT NULL,
  "metrics_json" TEXT NOT NULL,
  "checked_at" INTEGER NOT NULL,
  "next_at" INTEGER NOT NULL,
  "status" TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ranked_profiles_due" ON "ranked_profiles" ("next_at");
