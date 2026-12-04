-- BROS Production v1.0 Migration: Photos, Notifications, Rich Bro Profiles

ALTER TABLE users ADD COLUMN fiscal_type TEXT NOT NULL DEFAULT 'occasionale';
ALTER TABLE users ADD COLUMN has_own_tools INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN zones_covered TEXT NOT NULL DEFAULT 'Siracusa, Ortigia';

CREATE TABLE IF NOT EXISTS task_photos (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  data_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_task_photos_task ON task_photos(task_id, sort_order ASC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  task_id TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- Enrich initial Siracusa Bro profiles with covered zones & tools
UPDATE users SET zones_covered = 'Ortigia, Borgata, Neapolis, Tiche', has_own_tools = 1, fiscal_type = 'piva' WHERE id = 'usr-luca-bro';
UPDATE users SET zones_covered = 'Ortigia, Borgata, Umbertino', has_own_tools = 1, fiscal_type = 'piva' WHERE id = 'usr-elena-bro';
UPDATE users SET zones_covered = 'Fontane Bianche, Arenella, Plemmirio, Cassibile', has_own_tools = 1, fiscal_type = 'piva' WHERE id = 'usr-salvo-bro';
UPDATE users SET zones_covered = 'Siracusa centro, Tiche, Grottasanta, Belvedere', has_own_tools = 1, fiscal_type = 'occasionale' WHERE id = 'usr-matteo-bro';
