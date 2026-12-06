-- Failed-login tracking for lockouts (per IP address and for the account).
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,           -- "ip:<address>" or "account"
  fails INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  locked_until INTEGER NOT NULL DEFAULT 0,
  lock_count INTEGER NOT NULL DEFAULT 0
);

-- Small key/value settings (session epoch, last 2FA code used, ...).
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
