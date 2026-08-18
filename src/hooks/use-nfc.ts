import { useCallback, useEffect, useState } from 'react';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

import { decodeTagUid, encodeTagUid } from '@/lib/nfc';

export type NfcSupport = 'checking' | 'supported' | 'unsupported' | 'disabled' | 'error';

function nfcErrorMessage(e: unknown): string {
  const msg =
    e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : '';
  const s = msg.toLowerCase();
  if (s.includes('cancel')) return '已取消掃描';
  if (s.includes('timeout')) return '掃描逾時，請再試一次';
  if (s.includes('not support')) return '此裝置不支援 NFC';
  if (s.includes('disabled') || s.includes('radio')) return 'NFC 未開啟';
  return msg || 'NFC 操作失敗';
}

export function useNfc() {
  const [support, setSupport] = useState<NfcSupport>('checking');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recheck = useCallback(async () => {
    // Step 1: ask the API if NFC is supported (may return false on some devices
    // even when NFC hardware is present, e.g. when <uses-feature> isn't merged)
    let apiSaysSupported = false;
    try {
      apiSaysSupported = await NfcManager.isSupported();
    } catch {
      // isSupported() itself threw — unusual, but don't give up yet
    }

    // Step 2: try to initialize NFC regardless of the isSupported() result.
    // On many Android devices (especially Xiaomi/Redmi) isSupported() may
    // return false even though NFC works fine once start() is called.
    try {
      await NfcManager.start();
      const enabled = await NfcManager.isEnabled();
      setSupport(enabled ? 'supported' : 'disabled');
      setError(null);
    } catch (e) {
      // start() failed. Only claim "unsupported" if isSupported() also
      // said no; otherwise surface the real error.
      if (!apiSaysSupported) {
        setSupport('unsupported');
      } else {
        setError(nfcErrorMessage(e));
        setSupport('error');
      }
    }
  }, []);

  useEffect(() => {
    recheck();
  }, [recheck]);

  const clearError = useCallback(() => setError(null), []);

  /** 掃描並讀取 NDEF 文字 uid；取消 / 無 NDEF 回傳 null */
  const readUid = useCallback(async (): Promise<string | null> => {
    setError(null);
    setBusy(true);
    try {
      await NfcManager.requestTechnology(NfcTech.Ndef);
      try {
        const tag = await NfcManager.getTag();
        return decodeTagUid(tag);
      } finally {
        await NfcManager.cancelTechnologyRequest();
      }
    } catch (e) {
      setError(nfcErrorMessage(e));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  /** 把 uid 寫入標籤；成功回傳 true */
  const writeUid = useCallback(async (uid: string): Promise<boolean> => {
    setError(null);
    setBusy(true);
    try {
      await NfcManager.requestTechnology(NfcTech.Ndef);
      try {
        await NfcManager.ndefHandler.writeNdefMessage(encodeTagUid(uid));
        return true;
      } finally {
        await NfcManager.cancelTechnologyRequest();
      }
    } catch (e) {
      setError(nfcErrorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const openSettings = useCallback(async () => {
    try {
      if (typeof NfcManager.goToNfcSetting === 'function') {
        await NfcManager.goToNfcSetting();
      }
    } catch {
      // ignore
    }
  }, []);

  return { support, busy, error, recheck, clearError, readUid, writeUid, openSettings };
}
