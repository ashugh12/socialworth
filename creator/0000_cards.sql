CREATE TABLE public_cards (id TEXT PRIMARY KEY NOT NULL, snapshot TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE visitors (id TEXT PRIMARY KEY NOT NULL, seen INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX visitor_seen ON visitors(seen);
--> statement-breakpoint
CREATE TABLE quota (bucket TEXT PRIMARY KEY NOT NULL, uses INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX quota_expiry ON quota(expires);
