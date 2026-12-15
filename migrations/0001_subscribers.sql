CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  screen_name TEXT,
  created_at TEXT NOT NULL,
  source TEXT NOT NULL,
  ip_country TEXT,
  kit_status TEXT NOT NULL
);
