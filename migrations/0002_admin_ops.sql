-- Admin operations hardening: audit log + public order rate limiting.
-- Apply with: wrangler d1 migrations apply jxshoes-db --remote

-- Trail of every mutating admin action (order status changes, deletes, settings saves…)
CREATE TABLE IF NOT EXISTS admin_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts TEXT NOT NULL DEFAULT (datetime('now')),
    actor TEXT NOT NULL DEFAULT 'admin',
    action TEXT NOT NULL,
    target TEXT,
    details TEXT,
    ip TEXT
);

-- Per-IP throttle for the public POST /api/orders endpoint
CREATE TABLE IF NOT EXISTS order_attempts (
    ip TEXT NOT NULL,
    ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_attempts_ip_ts ON order_attempts(ip, ts);
