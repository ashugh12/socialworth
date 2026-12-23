CREATE TABLE connected_x_scores_v2 (
 username TEXT PRIMARY KEY COLLATE NOCASE NOT NULL,
 worth REAL NOT NULL CHECK(worth >= 0 AND worth <= 1000000)
);
--> statement-breakpoint
INSERT INTO connected_x_scores_v2(username,worth) SELECT username,worth FROM connected_x_scores;
--> statement-breakpoint
DROP TABLE connected_x_scores;
--> statement-breakpoint
ALTER TABLE connected_x_scores_v2 RENAME TO connected_x_scores;
