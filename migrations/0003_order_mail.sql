ALTER TABLE orders ADD COLUMN production_notified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN customer_confirmation_at TEXT;
ALTER TABLE orders ADD COLUMN customer_shipped_at TEXT;
ALTER TABLE orders ADD COLUMN owner_shipped_at TEXT;
