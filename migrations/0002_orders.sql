CREATE TABLE IF NOT EXISTS orders (
  session_id TEXT PRIMARY KEY,
  short_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  product TEXT NOT NULL,
  color TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  variant_id INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  printful_order_id TEXT,
  status TEXT NOT NULL,
  carrier TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  error TEXT,
  recipient_json TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS orders_lookup ON orders (short_id, email);
