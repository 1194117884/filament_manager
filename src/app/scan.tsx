import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { BarcodeScanner } from '@/components/barcode-scanner';
import { BindSpoolSheet } from '@/components/bind-spool-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, Chip, PrimaryButton } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import * as repo from '@/db/repository';
import { useDb } from '@/hooks/use-db';
import { useNfc } from '@/hooks/use-nfc';
import { uuid } from '@/lib/utils';
import type { MarkerType } from '@/types';

type ScanMode = 'nfc' | 'code';
type Pending = { kind: 'nfc' } | { kind: 'code'; code: string; codeType: MarkerType };

export default function ScanScreen() {
  const db = useDb();
  const { support, busy, error, recheck, clearError, readUid, writeUid, openSettings } = useNfc();
  const params = useLocalSearchParams<{ mode?: string }>();
  const initialMode: ScanMode = params.mode === 'code' ? 'code' : 'nfc';
  const [mode, setMode] = useState<ScanMode>(initialMode);
  const [bindVisible, setBindVisible] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  useFocusEffect(
    useCallback(() => {
      recheck();
    }, [recheck]),
  );

  const scanNfc = async () => {
    clearError();
    const uid = await readUid();
    if (uid) {
      const marker = await repo.getMarkerByCode(db, 'nfc', uid);
      if (marker) {
        router.push({ pathname: '/marker/[id]', params: { id: marker.id } });
        return;
      }
    }
    setPending({ kind: 'nfc' });
    setBindVisible(true);
  };

  const onCodeScanned = async (data: string, type: string) => {
    const codeType: MarkerType = type === 'qr' ? 'qrcode' : 'barcode';
    let marker = await repo.getMarkerByCode(db, codeType, data);
    if (!marker) {
      // 印出來的「同碼」QR / 條碼（內容 = NFC 標記的 code）也能識別到同一個標記
      marker = await repo.getMarkerByCode(db, 'nfc', data);
    }
    if (marker) {
      router.push({ pathname: '/marker/[id]', params: { id: marker.id } });
      return;
    }
    setPending({ kind: 'code', code: data, codeType });
    setBindVisible(true);
  };

  const enroll = async (spoolId: string) => {
    if (!pending) return;
    let marker;
    if (pending.kind === 'nfc') {
      const uid = uuid();
      const ok = await writeUid(uid);
      if (!ok) return;
      marker = await repo.createMarker(db, 'nfc', uid, null);
    } else {
      marker = await repo.createMarker(db, pending.codeType, pending.code, null);
    }
    await repo.bindMarkerToSpool(db, marker.id, spoolId);
    setBindVisible(false);
    setPending(null);
    router.push({ pathname: '/marker/[id]', params: { id: marker.id } });
  };

  const renderNfc = () => {
    if (support === 'checking') {
      return (
        <ThemedView style={styles.center}>
          <ThemedText themeColor="textSecondary">正在檢查 NFC 狀態…</ThemedText>
        </ThemedView>
      );
    }
    if (support === 'unsupported') {
      return (
        <ThemedView style={styles.center}>
          <Card style={styles.centerCard}>
            <ThemedText type="subtitle" style={styles.centerText}>
              此裝置不支援 NFC
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              iPhone 7 之後與多數 Android 手機都支援 NDEF 標籤
            </ThemedText>
          </Card>
        </ThemedView>
      );
    }
    if (support === 'error') {
      return (
        <ThemedView style={styles.center}>
          <Card style={styles.centerCard}>
            <ThemedText type="subtitle" style={styles.centerText}>
              NFC 初始化失敗
            </ThemedText>
            {error ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                {error}
              </ThemedText>
            ) : null}
            <PrimaryButton title="重試" onPress={recheck} />
          </Card>
        </ThemedView>
      );
    }
    if (support === 'disabled') {
      return (
        <ThemedView style={styles.center}>
          <Card style={styles.centerCard}>
            <ThemedText type="subtitle" style={styles.centerText}>
              NFC 未開啟
            </ThemedText>
            <PrimaryButton title="前往開啟 NFC" onPress={openSettings} />
          </Card>
        </ThemedView>
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.scanCard}>
          <ThemedText type="subtitle" style={styles.centerText}>
            NFC 掃描
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
            掃描已綁定的 NFC 標籤查看耗材；掃描空白標籤可註冊並綁定
          </ThemedText>
          <PrimaryButton title={busy ? '掃描中…' : '掃描 NFC 標籤'} onPress={scanNfc} disabled={busy} />
          {error ? (
            <ThemedText type="small" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}
        </Card>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.modeRow}>
        <Chip label="NFC" selected={mode === 'nfc'} onPress={() => setMode('nfc')} />
        <Chip label="條碼 / QR" selected={mode === 'code'} onPress={() => setMode('code')} />
      </View>

      {mode === 'nfc' ? renderNfc() : !bindVisible ? <BarcodeScanner onScanned={onCodeScanned} /> : null}

      <BindSpoolSheet
        visible={bindVisible}
        onClose={() => setBindVisible(false)}
        onPick={enroll}
        hint={pending && pending.kind === 'code' ? '掃到的碼：' + pending.code : null}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  centerCard: {
    gap: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    padding: Spacing.four,
  },
  scanCard: {
    gap: Spacing.three,
  },
  error: {
    color: '#E53935',
    textAlign: 'center',
  },
});