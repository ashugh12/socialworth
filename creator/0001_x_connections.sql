CREATE TABLE x_connections (owner TEXT PRIMARY KEY NOT NULL, context_id TEXT, handle TEXT, updated INTEGER NOT NULL, busy_until INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX x_connection_expiry ON x_connections(updated);
--> statement-breakpoint
CREATE TABLE x_browser_budget (month TEXT PRIMARY KEY NOT NULL, seconds INTEGER NOT NULL);
