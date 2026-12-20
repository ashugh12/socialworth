ALTER TABLE ranked_profiles ADD COLUMN owner_key TEXT;
--> statement-breakpoint
ALTER TABLE ranked_profiles ADD COLUMN claimed_name TEXT;
--> statement-breakpoint
ALTER TABLE ranked_profiles ADD COLUMN manager_hash TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX one_account_per_platform ON ranked_profiles(owner_key, platform);
--> statement-breakpoint
CREATE UNIQUE INDEX unique_creator ON ranked_profiles(claimed_name COLLATE NOCASE);
--> statement-breakpoint
UPDATE ranked_profiles SET username='profile-' || lower(hex(randomblob(12))) WHERE username IS NULL;
--> statement-breakpoint
CREATE TABLE claim_requests (
  request_id TEXT PRIMARY KEY NOT NULL,
  url TEXT NOT NULL,
  profile_key TEXT NOT NULL,
  owner_key TEXT NOT NULL,
  wanted_name TEXT NOT NULL,
  proof TEXT NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX claim_expiry ON claim_requests(expires);
--> statement-breakpoint
CREATE VIEW account_scores AS
SELECT p.profile_key, p.url, p.platform, p.handle, p.worth, p.status, p.scope,
       p.checked_at, p.metrics_json, p.username AS alias,
       COALESCE(p.owner_key,p.profile_key) AS person,
       COALESCE(o.claimed_name,p.username) AS username,
       p.owner_key IS NOT NULL AS verified,
       ROW_NUMBER() OVER(PARTITION BY p.platform ORDER BY p.worth DESC,p.profile_key) AS platform_rank
FROM ranked_profiles p LEFT JOIN ranked_profiles o ON o.profile_key=p.owner_key;
--> statement-breakpoint
CREATE VIEW global_scores AS
WITH totals AS (
  SELECT person,username,verified,COUNT(*) AS accounts,
    ROUND(MAX(worth)+MIN((SUM(worth)-MAX(worth))*.25, MAX(worth)*.5),2) AS total,
    MAX(status='stale') AS stale
  FROM account_scores GROUP BY person,username,verified
)
SELECT *, ROW_NUMBER() OVER(ORDER BY total DESC,person) AS global_rank FROM totals;
