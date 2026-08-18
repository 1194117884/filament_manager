import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA } from './schema';

const MARKERS_DDL = `
CREATE TABLE IF NOT EXISTS markers (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  code TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(type, code)
);
`;

const BINDINGS_NEW_DDL = `
CREATE TABLE bindings_new (
  id TEXT PRIMARY KEY NOT NULL,
  marker_id TEXT NOT NULL REFERENCES markers(id) ON DELETE CASCADE,
  spool_id TEXT NOT NULL REFERENCES spools(id) ON DELETE CASCADE,
  bound_at TEXT NOT NULL,
  unbound_at TEXT
);
`;

const LABEL_TEMPLATES_DDL = `
CREATE TABLE IF NOT EXISTS label_templates (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

const FARM_SETTINGS_DDL = `
CREATE TABLE IF NOT EXISTS farm_settings (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL DEFAULT '我的打印農場',
  photo_uri TEXT,
  updated_at TEXT NOT NULL
);
`;

async function hasTable(db: SQLiteDatabase, name: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = ?",
    [name],
  );
  return (row?.n ?? 0) > 0;
}

/** v1（tags 表）→ v2（markers 表）遷移：把舊 NFC 標籤資料搬到 markers，bindings.tag_id → marker_id */
async function migrateV1ToV2(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync(MARKERS_DDL);
    await db.execAsync(
      "INSERT OR IGNORE INTO markers (id, type, code, label, created_at) SELECT id, 'nfc', uid, label, created_at FROM tags",
    );
    await db.execAsync('DROP TABLE IF EXISTS bindings_new');
    await db.execAsync(BINDINGS_NEW_DDL);
    await db.execAsync(
      'INSERT INTO bindings_new (id, marker_id, spool_id, bound_at, unbound_at) SELECT id, tag_id, spool_id, bound_at, unbound_at FROM bindings',
    );
    await db.execAsync('DROP TABLE bindings');
    await db.execAsync('ALTER TABLE bindings_new RENAME TO bindings');
    await db.execAsync('DROP TABLE tags');
  });
}

/** v2 → v3：新增 label_templates 表 */
async function migrateV2ToV3(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(LABEL_TEMPLATES_DDL);
}

/** v3 → v4：新增 farm_settings 表 */
async function migrateV3ToV4(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(FARM_SETTINGS_DDL);
}

/** 開啟資料庫後執行建表 / 遷移 */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  if (await hasTable(db, 'tags')) {
    await migrateV1ToV2(db);
  }
  if (!(await hasTable(db, 'label_templates'))) {
    await migrateV2ToV3(db);
  }
  if (!(await hasTable(db, 'farm_settings'))) {
    await migrateV3ToV4(db);
  }
  await db.execAsync(SCHEMA);
}
