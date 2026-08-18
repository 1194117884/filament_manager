// 領域模型類型（與 SQLite 表的 snake_case 欄位對應，repository 層負責轉換）

export type SpoolStatus = 'active' | 'empty' | 'archived';

/** 一捲耗材（線盤） */
export interface Spool {
  id: string;
  /** 顯示名稱，例如「拓竹 PLA 白色」 */
  name: string;
  brand: string | null;
  /** 材質，如 PLA / PETG / ABS / TPU */
  material: string;
  colorName: string | null;
  /** 顏色 hex，例如 #E53935 */
  colorHex: string | null;
  /** 線徑 mm */
  diameter: number;
  /** 初始淨重（克） */
  netWeightG: number;
  /** 空線盤重量（克），可選，用於上秤校準 */
  spoolWeightG: number | null;
  /** 目前剩餘（克） */
  remainingG: number;
  /** 購入價格 */
  price: number | null;
  currency: string;
  /** 購入日期 YYYY-MM-DD */
  purchaseDate: string | null;
  status: SpoolStatus;
  notes: string | null;
  /** 耗材照片（頭像） */
  photoUri: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 消耗 / 調整記錄。kind=usage 時 grams 為消耗克數；kind=adjust 時 grams 為調整後的剩餘克數。 */
export type ConsumptionKind = 'usage' | 'adjust';

export interface Consumption {
  id: string;
  spoolId: string;
  kind: ConsumptionKind;
  grams: number;
  note: string | null;
  recordedAt: string;
}

/** 消耗記錄含耗材資訊（用於統計頁） */
export interface ConsumptionWithSpool extends Consumption {
  spoolName: string;
  spoolMaterial: string;
  spoolColorName: string | null;
  spoolColorHex: string | null;
}

// ---------------------------------------------------------------------------
// 識別標記（marker）：NFC 標籤 / 條碼 / 二維碼，統一的一種「物理身份」
// ---------------------------------------------------------------------------

export type MarkerType = 'nfc' | 'barcode' | 'qrcode';

export interface Marker {
  id: string;
  type: MarkerType;
  /** 唯一識別碼：NFC = 寫入的 FMR:<uuid>；條碼/QR = 掃到的內容 */
  code: string;
  label: string | null;
  createdAt: string;
}

/** 標記與耗材的綁定記錄。同一個標記可依時間綁定到不同耗材，歷史完整保留。 */
export interface Binding {
  id: string;
  markerId: string;
  spoolId: string;
  boundAt: string;
  /** null 表示目前仍綁定中 */
  unboundAt: string | null;
}

/** 綁定歷史（含耗材資訊，用於展示） */
export interface BindingWithSpool extends Binding {
  spoolName: string;
  spoolMaterial: string;
  spoolColorName: string | null;
  spoolColorHex: string | null;
}

/** 標記（含綁定歷史） */
export interface MarkerWithBindings extends Marker {
  bindings: BindingWithSpool[];
  activeSpoolId: string | null;
}

/** 標記列表用的視圖：含目前綁定的耗材資訊 */
export interface MarkerWithActiveSpool extends Marker {
  activeSpoolId: string | null;
  activeSpoolName: string | null;
  activeSpoolMaterial: string | null;
  activeSpoolColorHex: string | null;
}

export interface SpoolInput {
  name: string;
  brand: string | null;
  material: string;
  colorName: string | null;
  colorHex: string | null;
  diameter: number;
  netWeightG: number;
  spoolWeightG: number | null;
  price: number | null;
  currency: string;
  purchaseDate: string | null;
  notes: string | null;
  photoUri: string | null;
}

export interface FarmSettings {
  id: string;
  name: string;
  photoUri: string | null;
  updatedAt: string;
}

export interface LabelTemplate {
  id: string;
  title: string;
  createdAt: string;
}

export interface Stats {
  totalSpools: number;
  activeSpools: number;
  emptySpools: number;
  totalRemainingG: number;
  totalCapacityG: number;
  totalSpent: number;
  /** 尚未用完部分的估算價值（依購入價等比例） */
  estimatedValueG: number;
  byMaterial: { material: string; count: number; remainingG: number; spent: number }[];
  byBrand: { brand: string; count: number; spent: number }[];
  byColor: { colorName: string; colorHex: string | null; count: number; remainingG: number }[];
}
