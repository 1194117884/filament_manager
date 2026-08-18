// SQLite 資料表結構（snake_case 欄位；repository 層轉成 camelCase 實體）

export const SCHEMA_VERSION = 4;

export const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS spools (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  material TEXT NOT NULL,
  color_name TEXT,
  color_hex TEXT,
  diameter REAL NOT NULL DEFAULT 1.75,
  net_weight_g REAL NOT NULL,
  spool_weight_g REAL,
  remaining_g REAL NOT NULL,
  price REAL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  purchase_date TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  photo_uri TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS consumptions (
  id TEXT PRIMARY KEY NOT NULL,
  spool_id TEXT NOT NULL REFERENCES spools(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'usage',
  grams REAL NOT NULL,
  note TEXT,
  recorded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS markers (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  code TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(type, code)
);

CREATE TABLE IF NOT EXISTS bindings (
  id TEXT PRIMARY KEY NOT NULL,
  marker_id TEXT NOT NULL REFERENCES markers(id) ON DELETE CASCADE,
  spool_id TEXT NOT NULL REFERENCES spools(id) ON DELETE CASCADE,
  bound_at TEXT NOT NULL,
  unbound_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_consumptions_spool ON consumptions(spool_id);
CREATE INDEX IF NOT EXISTS idx_bindings_marker ON bindings(marker_id);
CREATE INDEX IF NOT EXISTS idx_bindings_spool ON bindings(spool_id);

CREATE TABLE IF NOT EXISTS label_templates (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS farm_settings (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL DEFAULT '我的打印農場',
  photo_uri TEXT,
  updated_at TEXT NOT NULL
);
`;
