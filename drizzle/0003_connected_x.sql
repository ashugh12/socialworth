CREATE TABLE connected_x_scores (
 username TEXT PRIMARY KEY COLLATE NOCASE NOT NULL,
 worth REAL NOT NULL CHECK(worth >= 0 AND worth <= 190)
);
