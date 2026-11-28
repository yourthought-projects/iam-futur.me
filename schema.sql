-- Cloudflare D1 (SQLite) Schema for iam-futur.me
-- Offline-First + LWW (updated_at) + Tombstones (deleted_at)
-- NOTE: Progress photos (S.photos, Base64) are intentionally excluded and stay local on device.

PRAGMA foreign_keys = ON;

-- 1. Auth & Sessions (server-validated identity)
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  user_id TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- 2. User Profile & Nutrition Targets
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT,
  sex TEXT DEFAULT 'm',
  age INTEGER DEFAULT 30,
  height REAL,
  goal INTEGER DEFAULT 2200,
  macros_json TEXT,
  plan TEXT,
  meta_name TEXT,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

-- 3. Routines
CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  days_json TEXT NOT NULL,
  start_date TEXT,
  until_date TEXT,
  ex_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_routines_user_upd ON routines(user_id, updated_at);

-- 4. Workout Sets (keyed per user + date + routineId|exIdx)
CREATE TABLE IF NOT EXISTS workout_sets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  entry_key TEXT NOT NULL,
  ex_name TEXT NOT NULL,
  sets_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sets_user_upd ON workout_sets(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_sets_user_date ON workout_sets(user_id, date);

-- 5. Meals
CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  portion TEXT DEFAULT '',
  kcal INTEGER DEFAULT 0,
  protein INTEGER DEFAULT 0,
  carbs INTEGER DEFAULT 0,
  fat INTEGER DEFAULT 0,
  ok INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_meals_user_upd ON meals(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals(user_id, date);

-- 6. Body Logs (weight + body measurements)
CREATE TABLE IF NOT EXISTS body_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('weight', 'measure')),
  date TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_body_user_upd ON body_logs(user_id, updated_at);

-- 7. Notes
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  text TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_notes_user_upd ON notes(user_id, updated_at);

-- 8. Measurable Goals (S.meta.o)
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  start_val REAL DEFAULT 0,
  target_val REAL DEFAULT 0,
  current_val REAL DEFAULT 0,
  unit TEXT DEFAULT '',
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_goals_user_upd ON goals(user_id, updated_at);

-- 9. Custom Nutrition Plans (S.customPlans)
CREATE TABLE IF NOT EXISTS custom_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  macros_json TEXT NOT NULL,
  meals_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_cplans_user_upd ON custom_plans(user_id, updated_at);

-- 10. Custom Exercises (S.cx — without Base64 image blobs)
CREATE TABLE IF NOT EXISTS custom_exercises (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  m1_json TEXT NOT NULL,
  m2_json TEXT NOT NULL,
  description TEXT DEFAULT '',
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_cex_user_upd ON custom_exercises(user_id, updated_at);

-- 11. Partner Mode Links
CREATE TABLE IF NOT EXISTS partner_links (
  id TEXT PRIMARY KEY,
  user_a_id TEXT NOT NULL,
  user_b_id TEXT,
  partner_name TEXT,
  partner_sex TEXT DEFAULT 'f',
  invite_code TEXT UNIQUE,
  cycle_months INTEGER DEFAULT 1,
  shared_rid TEXT,
  start_date TEXT,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_plinks_user_a ON partner_links(user_a_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_plinks_user_b ON partner_links(user_b_id, updated_at);

-- 12. Partner Mode Sessions (partner sets, Team WOD & badges)
CREATE TABLE IF NOT EXISTS partner_sessions (
  id TEXT PRIMARY KEY,
  link_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  b_sets_json TEXT,
  wod_json TEXT,
  badges_json TEXT,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_psessions_link_upd ON partner_sessions(link_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_psessions_user_upd ON partner_sessions(user_id, updated_at);

-- 13. Tombstones (prevents deleted items from resurrecting on older devices)
CREATE TABLE IF NOT EXISTS tombstones (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  entity TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  deleted_at INTEGER NOT NULL,
  UNIQUE(user_id, entity, ref_id)
);
CREATE INDEX IF NOT EXISTS idx_tombstones_user_del ON tombstones(user_id, deleted_at);

