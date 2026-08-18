// 資料存取層：所有 SQLite 讀寫與業務流程都集中在這裡。
// 每個函式第一個參數為 SQLiteDatabase（由 SQLiteProvider 提供）。

import type { SQLiteDatabase } from 'expo-sqlite';

import { uuid, nowIso } from '@/lib/utils';
import { SCHEMA_VERSION } from './schema';
import type {
  Binding,
  BindingWithSpool,
  Consumption,
  ConsumptionWithSpool,
  FarmSettings,
  LabelTemplate,
  Marker,
  MarkerType,
  MarkerWithActiveSpool,
  MarkerWithBindings,
  Spool,
  SpoolInput,
  SpoolStatus,
  Stats,
} from '@/types';

const SPOOL_SELECT =
  'SELECT id, name, brand, material, color_name AS colorName, color_hex AS colorHex, ' +
  'diameter, net_weight_g AS netWeightG, spool_weight_g AS spoolWeightG, ' +
  'remaining_g AS remainingG, price, currency, purchase_date AS purchaseDate, ' +
  'status, notes, photo_uri AS photoUri, created_at AS createdAt, updated_at AS updatedAt FROM spools';

const CONSUMPTION_SELECT =
  'SELECT id, spool_id AS spoolId, kind, grams, note, recorded_at AS recordedAt FROM consumptions';

const MARKER_SELECT = 'SELECT id, type, code, label, created_at AS createdAt FROM markers';

// ---------------------------------------------------------------------------
// Spools
// ---------------------------------------------------------------------------

export async function createSpool(db: SQLiteDatabase, input: SpoolInput): Promise<Spool> {
  const id = uuid();
  const now = nowIso();
  const spool: Spool = {
    id,
    name: input.name,
    brand: input.brand,
    material: input.material,
    colorName: input.colorName,
    colorHex: input.colorHex,
    diameter: input.diameter,
    netWeightG: input.netWeightG,
    spoolWeightG: input.spoolWeightG,
    remainingG: input.netWeightG,
    price: input.price,
    currency: input.currency,
    purchaseDate: input.purchaseDate,
    status: 'active',
    notes: input.notes,
    photoUri: input.photoUri,
    createdAt: now,
    updatedAt: now,
  };

  await db.runAsync(
    'INSERT INTO spools (id, name, brand, material, color_name, color_hex, diameter, ' +
      'net_weight_g, spool_weight_g, remaining_g, price, currency, purchase_date, status, notes, photo_uri, created_at, updated_at) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      spool.id,
      spool.name,
      spool.brand,
      spool.material,
      spool.colorName,
      spool.colorHex,
      spool.diameter,
      spool.netWeightG,
      spool.spoolWeightG,
      spool.remainingG,
      spool.price,
      spool.currency,
      spool.purchaseDate,
      spool.status,
      spool.notes,
      spool.photoUri,
      spool.createdAt,
      spool.updatedAt,
    ],
  );

  return spool;
}

export async function getSpool(db: SQLiteDatabase, id: string): Promise<Spool | null> {
  return db.getFirstAsync<Spool>(SPOOL_SELECT + ' WHERE id = ?', [id]);
}

export async function listSpools(db: SQLiteDatabase, status?: SpoolStatus): Promise<Spool[]> {
  if (status) {
    return db.getAllAsync<Spool>(SPOOL_SELECT + ' WHERE status = ? ORDER BY updated_at DESC', [status]);
  }
  return db.getAllAsync<Spool>(SPOOL_SELECT + ' ORDER BY updated_at DESC');
}

export async function updateSpool(db: SQLiteDatabase, id: string, input: SpoolInput): Promise<void> {
  const now = nowIso();
  await db.runAsync(
    'UPDATE spools SET name = ?, brand = ?, material = ?, color_name = ?, color_hex = ?, diameter = ?, ' +
      'net_weight_g = ?, spool_weight_g = ?, price = ?, currency = ?, purchase_date = ?, notes = ?, photo_uri = ?, updated_at = ? WHERE id = ?',
    [
      input.name,
      input.brand,
      input.material,
      input.colorName,
      input.colorHex,
      input.diameter,
      input.netWeightG,
      input.spoolWeightG,
      input.price,
      input.currency,
      input.purchaseDate,
      input.notes,
      input.photoUri,
      now,
      id,
    ],
  );
  await db.runAsync('UPDATE spools SET remaining_g = MIN(remaining_g, net_weight_g) WHERE id = ?', [id]);
}

export async function setSpoolStatus(db: SQLiteDatabase, id: string, status: SpoolStatus): Promise<void> {
  await db.runAsync('UPDATE spools SET status = ?, updated_at = ? WHERE id = ?', [status, nowIso(), id]);
}

export async function deleteSpool(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM spools WHERE id = ?', [id]);
}

// ---------------------------------------------------------------------------
// Consumptions
// ---------------------------------------------------------------------------

export async function recordUsage(db: SQLiteDatabase, spoolId: string, grams: number, note: string | null): Promise<void> {
  await db.withTransactionAsync(async () => {
    const id = uuid();
    const now = nowIso();
    await db.runAsync(
      "INSERT INTO consumptions (id, spool_id, kind, grams, note, recorded_at) VALUES (?, ?, 'usage', ?, ?, ?)",
      [id, spoolId, grams, note, now],
    );
    await db.runAsync(
      'UPDATE spools SET remaining_g = MAX(0, remaining_g - ?), updated_at = ? WHERE id = ?',
      [grams, now, spoolId],
    );
  });
}

export async function adjustRemaining(db: SQLiteDatabase, spoolId: string, targetGrams: number, note: string | null): Promise<void> {
  await db.withTransactionAsync(async () => {
    const id = uuid();
    const now = nowIso();
    await db.runAsync(
      "INSERT INTO consumptions (id, spool_id, kind, grams, note, recorded_at) VALUES (?, ?, 'adjust', ?, ?, ?)",
      [id, spoolId, targetGrams, note, now],
    );
    await db.runAsync(
      'UPDATE spools SET remaining_g = ?, updated_at = ? WHERE id = ?',
      [targetGrams, now, spoolId],
    );
  });
}

export async function listConsumptions(db: SQLiteDatabase, spoolId: string): Promise<Consumption[]> {
  return db.getAllAsync<Consumption>(
    CONSUMPTION_SELECT + ' WHERE spool_id = ? ORDER BY recorded_at DESC, rowid DESC',
    [spoolId],
  );
}

/** 查詢指定日期範圍的消耗記錄（含耗材資訊），用於統計頁 */
export async function listConsumptionsByDateRange(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string,
): Promise<ConsumptionWithSpool[]> {
  return db.getAllAsync<ConsumptionWithSpool>(
    'SELECT c.id, c.spool_id AS spoolId, c.kind, c.grams, c.note, c.recorded_at AS recordedAt, ' +
      's.name AS spoolName, s.material AS spoolMaterial, s.color_name AS spoolColorName, s.color_hex AS spoolColorHex ' +
      'FROM consumptions c JOIN spools s ON s.id = c.spool_id ' +
      'WHERE c.recorded_at >= ? AND c.recorded_at <= ? ' +
      'ORDER BY c.recorded_at DESC',
    [startDate, endDate],
  );
}

export async function deleteConsumption(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ kind: string; grams: number; spool_id: string; net_weight_g: number }>(
      'SELECT c.kind AS kind, c.grams AS grams, c.spool_id AS spool_id, s.net_weight_g AS net_weight_g ' +
        'FROM consumptions c JOIN spools s ON s.id = c.spool_id WHERE c.id = ?',
      [id],
    );
    if (row && row.kind === 'usage') {
      await db.runAsync(
        'UPDATE spools SET remaining_g = MIN(net_weight_g, remaining_g + ?), updated_at = ? WHERE id = ?',
        [row.grams, nowIso(), row.spool_id],
      );
    }
    await db.runAsync('DELETE FROM consumptions WHERE id = ?', [id]);
  });
}

export async function getConsumedGrams(db: SQLiteDatabase, spoolId: string): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    "SELECT COALESCE(SUM(grams), 0) AS total FROM consumptions WHERE spool_id = ? AND kind = 'usage'",
    [spoolId],
  );
  return row?.total ?? 0;
}

// ---------------------------------------------------------------------------
// Markers & Bindings
// ---------------------------------------------------------------------------

export async function createMarker(db: SQLiteDatabase, type: MarkerType, code: string, label: string | null): Promise<Marker> {
  const id = uuid();
  const now = nowIso();
  await db.runAsync(
    'INSERT OR IGNORE INTO markers (id, type, code, label, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, type, code, label, now],
  );
  const existing = await getMarkerByCode(db, type, code);
  return existing ?? { id, type, code, label, createdAt: now };
}

export async function getMarkerByCode(db: SQLiteDatabase, type: MarkerType, code: string): Promise<Marker | null> {
  return db.getFirstAsync<Marker>(MARKER_SELECT + ' WHERE type = ? AND code = ?', [type, code]);
}

export async function getMarker(db: SQLiteDatabase, id: string): Promise<Marker | null> {
  return db.getFirstAsync<Marker>(MARKER_SELECT + ' WHERE id = ?', [id]);
}

export async function listMarkers(db: SQLiteDatabase): Promise<Marker[]> {
  return db.getAllAsync<Marker>(MARKER_SELECT + ' ORDER BY created_at DESC');
}

export async function updateMarkerLabel(db: SQLiteDatabase, id: string, label: string | null): Promise<void> {
  await db.runAsync('UPDATE markers SET label = ? WHERE id = ?', [label, id]);
}

export async function deleteMarker(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM markers WHERE id = ?', [id]);
}

export async function listMarkersWithActiveSpool(db: SQLiteDatabase): Promise<MarkerWithActiveSpool[]> {
  return db.getAllAsync<MarkerWithActiveSpool>(
    'SELECT m.id, m.type, m.code, m.label, m.created_at AS createdAt, ' +
      's.id AS activeSpoolId, s.name AS activeSpoolName, s.material AS activeSpoolMaterial, ' +
      's.color_hex AS activeSpoolColorHex ' +
      'FROM markers m ' +
      'LEFT JOIN bindings b ON b.marker_id = m.id AND b.unbound_at IS NULL ' +
      'LEFT JOIN spools s ON s.id = b.spool_id ' +
      'ORDER BY m.created_at DESC',
  );
}

/** 將標記綁定到耗材：先關閉該標記現有的有效綁定，再建立新綁定。歷史全部保留。 */
export async function bindMarkerToSpool(db: SQLiteDatabase, markerId: string, spoolId: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    const now = nowIso();
    await db.runAsync('UPDATE bindings SET unbound_at = ? WHERE marker_id = ? AND unbound_at IS NULL', [now, markerId]);
    await db.runAsync(
      'INSERT INTO bindings (id, marker_id, spool_id, bound_at, unbound_at) VALUES (?, ?, ?, ?, NULL)',
      [uuid(), markerId, spoolId, now],
    );
  });
}

export async function getActiveBindingForMarker(db: SQLiteDatabase, markerId: string): Promise<Binding | null> {
  return db.getFirstAsync<Binding>(
    'SELECT id, marker_id AS markerId, spool_id AS spoolId, bound_at AS boundAt, unbound_at AS unboundAt ' +
      'FROM bindings WHERE marker_id = ? AND unbound_at IS NULL LIMIT 1',
    [markerId],
  );
}

/** 某捲耗材目前綁定的所有標記（一捲耗材可同時有 NFC + 條碼 + QR） */
export async function getActiveMarkersForSpool(db: SQLiteDatabase, spoolId: string): Promise<Marker[]> {
  return db.getAllAsync<Marker>(
    'SELECT m.id, m.type, m.code, m.label, m.created_at AS createdAt FROM markers m ' +
      'JOIN bindings b ON b.marker_id = m.id ' +
      'WHERE b.spool_id = ? AND b.unbound_at IS NULL ORDER BY m.created_at ASC',
    [spoolId],
  );
}

export async function getBindingHistory(db: SQLiteDatabase, markerId: string): Promise<BindingWithSpool[]> {
  return db.getAllAsync<BindingWithSpool>(
    'SELECT b.id, b.marker_id AS markerId, b.spool_id AS spoolId, b.bound_at AS boundAt, b.unbound_at AS unboundAt, ' +
      's.name AS spoolName, s.material AS spoolMaterial, s.color_name AS spoolColorName, s.color_hex AS spoolColorHex ' +
      'FROM bindings b LEFT JOIN spools s ON s.id = b.spool_id ' +
      'WHERE b.marker_id = ? ORDER BY b.bound_at DESC',
    [markerId],
  );
}

export async function getMarkerWithBindings(db: SQLiteDatabase, markerId: string): Promise<MarkerWithBindings | null> {
  const marker = await getMarker(db, markerId);
  if (!marker) return null;
  const bindings = await getBindingHistory(db, markerId);
  const active = bindings.find((b) => b.unboundAt == null);
  return { ...marker, bindings, activeSpoolId: active ? active.spoolId : null };
}

export async function unbindMarker(db: SQLiteDatabase, markerId: string): Promise<void> {
  await db.runAsync('UPDATE bindings SET unbound_at = ? WHERE marker_id = ? AND unbound_at IS NULL', [nowIso(), markerId]);
}

// ---------------------------------------------------------------------------
// 換新料（核心流程）
// ---------------------------------------------------------------------------

/** 更換耗材：舊耗材標記為已用完，建立新耗材，並把舊耗材綁定的所有標記重新綁到新耗材。 */
export async function replaceSpool(db: SQLiteDatabase, oldSpoolId: string, newInput: SpoolInput): Promise<Spool> {
  let newSpool: Spool | null = null;
  await db.withTransactionAsync(async () => {
    const now = nowIso();
    await db.runAsync("UPDATE spools SET status = 'empty', updated_at = ? WHERE id = ?", [now, oldSpoolId]);

    newSpool = await createSpool(db, newInput);

    const markers = await db.getAllAsync<{ markerId: string }>(
      'SELECT marker_id AS markerId FROM bindings WHERE spool_id = ? AND unbound_at IS NULL',
      [oldSpoolId],
    );
    for (const m of markers) {
      await db.runAsync('UPDATE bindings SET unbound_at = ? WHERE marker_id = ? AND unbound_at IS NULL', [now, m.markerId]);
      await db.runAsync(
        'INSERT INTO bindings (id, marker_id, spool_id, bound_at, unbound_at) VALUES (?, ?, ?, ?, NULL)',
        [uuid(), m.markerId, newSpool.id, now],
      );
    }
  });
  return newSpool!;
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export async function getStats(db: SQLiteDatabase): Promise<Stats> {
  const spools = await listSpools(db);
  const active = spools.filter((s) => s.status === 'active');
  const empty = spools.filter((s) => s.status === 'empty');

  const totalRemainingG = active.reduce((acc, s) => acc + s.remainingG, 0);
  const totalCapacityG = spools.filter((s) => s.status !== 'archived').reduce((acc, s) => acc + s.netWeightG, 0);
  const totalSpent = spools.reduce((acc, s) => acc + (s.price ?? 0), 0);
  const estimatedValueG = spools.reduce(
    (acc, s) => acc + (s.price ?? 0) * (Math.max(0, s.remainingG) / Math.max(1, s.netWeightG)),
    0,
  );

  const byMaterialMap = new Map<string, { material: string; count: number; remainingG: number; spent: number }>();
  for (const s of active) {
    const key = s.material || '未分類';
    const cur = byMaterialMap.get(key) ?? { material: key, count: 0, remainingG: 0, spent: 0 };
    cur.count += 1;
    cur.remainingG += s.remainingG;
    cur.spent += s.price ?? 0;
    byMaterialMap.set(key, cur);
  }
  const byMaterial = Array.from(byMaterialMap.values()).sort((a, b) => b.spent - a.spent);

  const byBrandMap = new Map<string, { brand: string; count: number; spent: number }>();
  for (const s of spools) {
    const key = s.brand || '未填品牌';
    const cur = byBrandMap.get(key) ?? { brand: key, count: 0, spent: 0 };
    cur.count += 1;
    cur.spent += s.price ?? 0;
    byBrandMap.set(key, cur);
  }
  const byBrand = Array.from(byBrandMap.values()).sort((a, b) => b.spent - a.spent);

  const byColorMap = new Map<string, { colorName: string; colorHex: string | null; count: number; remainingG: number }>();
  for (const s of spools) {
    const key = (s.colorHex || s.colorName || '未選色').toLowerCase();
    const cur = byColorMap.get(key) ?? { colorName: s.colorName || '未選色', colorHex: s.colorHex, count: 0, remainingG: 0 };
    cur.count += 1;
    cur.remainingG += s.remainingG;
    byColorMap.set(key, cur);
  }
  const byColor = Array.from(byColorMap.values()).sort((a, b) => b.count - a.count);

  return {
    totalSpools: spools.length,
    activeSpools: active.length,
    emptySpools: empty.length,
    totalRemainingG,
    totalCapacityG,
    totalSpent,
    estimatedValueG,
    byMaterial,
    byBrand,
    byColor,
  };
}

// ---------------------------------------------------------------------------
// 農場設定
// ---------------------------------------------------------------------------

export async function getFarmSettings(db: SQLiteDatabase): Promise<FarmSettings | null> {
  return db.getFirstAsync<FarmSettings>(
    'SELECT id, name, photo_uri AS photoUri, updated_at AS updatedAt FROM farm_settings LIMIT 1',
  );
}

export async function ensureFarmSettings(db: SQLiteDatabase): Promise<FarmSettings> {
  const existing = await getFarmSettings(db);
  if (existing) return existing;
  const id = uuid();
  const now = nowIso();
  await db.runAsync(
    'INSERT INTO farm_settings (id, name, photo_uri, updated_at) VALUES (?, ?, ?, ?)',
    [id, '我的打印農場', null, now],
  );
  return { id, name: '我的打印農場', photoUri: null, updatedAt: now };
}

export async function updateFarmSettings(
  db: SQLiteDatabase,
  name: string,
  photoUri: string | null,
): Promise<void> {
  await db.runAsync(
    'UPDATE farm_settings SET name = ?, photo_uri = ?, updated_at = ?',
    [name, photoUri, nowIso()],
  );
}

// ---------------------------------------------------------------------------
// 標籤範本
// ---------------------------------------------------------------------------

export async function listLabelTemplates(db: SQLiteDatabase): Promise<LabelTemplate[]> {
  return db.getAllAsync<LabelTemplate>(
    'SELECT id, title, created_at AS createdAt FROM label_templates ORDER BY created_at DESC',
  );
}

export async function createLabelTemplate(db: SQLiteDatabase, title: string): Promise<LabelTemplate> {
  const id = uuid();
  const now = nowIso();
  await db.runAsync(
    'INSERT INTO label_templates (id, title, created_at) VALUES (?, ?, ?)',
    [id, title, now],
  );
  return { id, title, createdAt: now };
}

export async function deleteLabelTemplate(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM label_templates WHERE id = ?', [id]);
}

// ---------------------------------------------------------------------------
// 匯出備份 / 清空
// ---------------------------------------------------------------------------

export interface BackupData {
  version: number;
  exportedAt: string;
  spools: Spool[];
  consumptions: Consumption[];
  markers: Marker[];
  bindings: Binding[];
}

export async function exportBackup(db: SQLiteDatabase): Promise<BackupData> {
  const spools = await listSpools(db);
  const consumptions = await db.getAllAsync<Consumption>(CONSUMPTION_SELECT + ' ORDER BY recorded_at ASC');
  const markers = await listMarkers(db);
  const bindings = await db.getAllAsync<Binding>(
    'SELECT id, marker_id AS markerId, spool_id AS spoolId, bound_at AS boundAt, unbound_at AS unboundAt FROM bindings ORDER BY bound_at ASC',
  );
  return { version: SCHEMA_VERSION, exportedAt: nowIso(), spools, consumptions, markers, bindings };
}

export async function clearAllData(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('DELETE FROM bindings; DELETE FROM consumptions; DELETE FROM markers; DELETE FROM spools;');
}

// ---------------------------------------------------------------------------
// 範例資料（用於首次體驗 / 測試）
// ---------------------------------------------------------------------------

export async function seedDemoData(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    const now = nowIso();
    const nfc = await createMarker(db, 'nfc', 'demo-nfc-' + uuid().slice(0, 8), 'AMS 槽位 1');

    const spoolA = await createSpool(db, {
      name: '拓竹 PLA Basic 白色',
      brand: 'Bambu Lab',
      material: 'PLA',
      colorName: '白色',
      colorHex: '#F5F5F5',
      diameter: 1.75,
      netWeightG: 1000,
      spoolWeightG: 250,
      price: 89,
      currency: 'CNY',
      purchaseDate: '2025-01-10',
      notes: '示範資料',
      photoUri: null,
    });
    await recordUsage(db, spoolA.id, 158, '示範：龍貓擺飾');
    await recordUsage(db, spoolA.id, 420, '示範：收納盒');
    await setSpoolStatus(db, spoolA.id, 'empty');
    await db.runAsync('UPDATE spools SET remaining_g = 0 WHERE id = ?', [spoolA.id]);

    const spoolB = await createSpool(db, {
      name: '拓竹 PLA Basic 黑色',
      brand: 'Bambu Lab',
      material: 'PLA',
      colorName: '黑色',
      colorHex: '#1A1A1A',
      diameter: 1.75,
      netWeightG: 1000,
      spoolWeightG: 250,
      price: 89,
      currency: 'CNY',
      purchaseDate: '2025-03-01',
      notes: '示範資料（換新料）',
      photoUri: null,
    });

    // 同一顆 NFC：先綁 A，再綁 B —— 展示換料綁定歷史
    await db.runAsync(
      'INSERT INTO bindings (id, marker_id, spool_id, bound_at, unbound_at) VALUES (?, ?, ?, ?, ?)',
      [uuid(), nfc.id, spoolA.id, now, now],
    );
    await bindMarkerToSpool(db, nfc.id, spoolB.id);

    const petg = await createSpool(db, {
      name: '三緯 PETG 紅色',
      brand: 'Sunlu',
      material: 'PETG',
      colorName: '紅色',
      colorHex: '#E53935',
      diameter: 1.75,
      netWeightG: 1000,
      spoolWeightG: 200,
      price: 75,
      currency: 'CNY',
      purchaseDate: '2025-04-20',
      notes: '示範資料',
      photoUri: null,
    });

    // 示範條碼標記：綁到 PETG
    const barcode = await createMarker(db, 'barcode', '6901234567890', 'PETG 條碼');
    await bindMarkerToSpool(db, barcode.id, petg.id);
  });
}
