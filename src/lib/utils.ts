// 通用工具：UUID、日期、重量與金額格式化

export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** 傳回 YYYY-MM-DD（本地時區） */
export function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 克 → 人類可讀重量 */
export function formatWeight(g: number | null | undefined): string {
  if (g == null || Number.isNaN(g)) return '—';
  if (Math.abs(g) >= 1000) {
    const kg = g / 1000;
    // 去掉末尾多餘的零：1.50 → 1.5，1.00 → 1
    const rounded = Number(kg.toFixed(2));
    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(2)} kg`;
  }
  // 小於 1000g 時顯示小數一位（若為整數則不顯示 .0）
  const rounded = Number(g.toFixed(1));
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} g`;
}

/** 剩餘百分比 0–100 */
export function percentRemaining(remaining: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((remaining / total) * 100)));
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  TWD: 'NT$',
  HKD: 'HK$',
  KRW: '₩',
};

export function formatMoney(amount: number | null | undefined, currency = 'CNY'): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  const sym = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  return `${sym}${amount.toFixed(2)}`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

/** 日期範圍輔助 */
export type DateRangePreset = 'today' | 'week' | 'month' | 'year';

export function getDateRange(preset: DateRangePreset): { start: string; end: string } {
  const now = new Date();
  const end = todayIso();

  let start: Date;
  switch (preset) {
    case 'today':
      start = now;
      break;
    case 'week': {
      start = new Date(now);
      const day = now.getDay();
      const diff = day === 0 ? 6 : day - 1; // 週一起始
      start.setDate(now.getDate() - diff);
      break;
    }
    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'year':
      start = new Date(now.getFullYear(), 0, 1);
      break;
  }
  return { start: toDateStr(start), end: toDateStr(new Date(end + 'T23:59:59')) };
}

function toDateStr(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 按日期分組消耗記錄 */
export function groupConsumptionsByDate<T extends { recordedAt: string }>(
  consumptions: T[],
  preset: DateRangePreset,
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const c of consumptions) {
    const d = new Date(c.recordedAt);
    let key: string;
    switch (preset) {
      case 'today':
        key = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        break;
      case 'week':
        key = d.toLocaleDateString('zh-CN', { weekday: 'short', month: 'numeric', day: 'numeric' });
        break;
      case 'month':
        key = d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
        break;
      case 'year':
        key = d.toLocaleDateString('zh-CN', { month: 'short' });
        break;
    }
    const list = groups.get(key) ?? [];
    list.push(c);
    groups.set(key, list);
  }
  return groups;
}

export function markerTypeLabel(type: string): string {
  if (type === 'nfc') return 'NFC';
  if (type === 'qrcode') return 'QR 碼';
  if (type === 'barcode') return '條碼';
  return type;
}
