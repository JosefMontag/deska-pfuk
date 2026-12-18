CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  font_id TEXT NOT NULL DEFAULT 'Petrona-245',
  scale REAL NOT NULL DEFAULT 1.0,
  tracking REAL NOT NULL DEFAULT 0.065,
  per_line_fit INTEGER NOT NULL DEFAULT 1,
  uppercase INTEGER NOT NULL DEFAULT 1,
  stone_color TEXT,
  text_color TEXT NOT NULL DEFAULT '#edcf87',
  author_name TEXT NOT NULL DEFAULT 'Anonym',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published',
  ip_hash TEXT,
  fp_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_proposals_status_created
  ON proposals(status, created_at DESC);

CREATE TABLE IF NOT EXISTS reactions (
  proposal_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (proposal_id, kind, voter_hash),
  FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reactions_proposal
  ON reactions(proposal_id);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  reporter_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_hash TEXT NOT NULL,
  target_type TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'block',
  reason TEXT NOT NULL DEFAULT '',
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bans_hash
  ON bans(target_hash);

CREATE TABLE IF NOT EXISTS og_images (
  proposal_id TEXT PRIMARY KEY,
  data_b64 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES ('moderation_mode', 'post');
