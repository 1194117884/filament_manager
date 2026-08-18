import { Ndef, type TagEvent } from 'react-native-nfc-manager';

// 我們寫入標籤的文字前綴，用於辨識這是「耗材管理」的標籤
export const NFC_PREFIX = 'FMR:';

/** 把 uid 編碼成要寫入 NDEF 標籤的位元組 */
export function encodeTagUid(uid: string): number[] {
  const record = Ndef.textRecord(NFC_PREFIX + uid);
  return Ndef.encodeMessage([record]);
}

/** 從掃到的標籤解出 uid；若非文字 NDEF 或為空，回傳 null */
export function decodeTagUid(tag: TagEvent | null): string | null {
  const msg = tag && tag.ndefMessage;
  if (!msg || msg.length === 0) return null;
  for (const rec of msg) {
    if (rec.tnf === Ndef.TNF_WELL_KNOWN) {
      try {
        let text = Ndef.text.decodePayload(new Uint8Array(rec.payload as number[]));
        text = (text || '').trim();
        if (text.startsWith(NFC_PREFIX)) return text.slice(NFC_PREFIX.length);
        if (text.length > 0) return text;
      } catch {
        // 略過無法解碼的記錄，繼續看下一筆
      }
    }
  }
  return null;
}
