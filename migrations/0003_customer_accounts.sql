-- Customer accounts: real registration, login, profiles and order history.
-- Apply with: wrangler d1 migrations apply jxshoes-db --remote

CREATE TABLE IF NOT EXISTS user_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    gender TEXT DEFAULT '',
    dob TEXT DEFAULT '',
    address TEXT DEFAULT '',
    city TEXT DEFAULT 'Dhaka',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_user_accounts_phone ON user_accounts(phone);

-- Link placed orders to the account that placed them (matched by session;
-- older guest orders stay linked by phone so they still show in history).
ALTER TABLE orders ADD COLUMN user_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
