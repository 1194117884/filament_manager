// 語意顏色與 accent
export const ACCENT = '#208AEF';
export const DANGER = '#E53935';
export const WARN = '#FB8C00';
export const SUCCESS = '#43A047';

/** 依剩餘百分比給出進度條顏色 */
export function remainingColor(percent: number): string {
  if (percent <= 15) return DANGER;
  if (percent <= 40) return WARN;
  return ACCENT;
}
