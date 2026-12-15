CREATE TABLE IF NOT EXISTS support_autoreplies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT NOT NULL,
  topic TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS support_autoreplies_sender ON support_autoreplies (sender, created_at);
