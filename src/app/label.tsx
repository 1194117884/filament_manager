import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Barcode from '@kichiyaki/react-native-barcode-generator';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';
import { Ionicons } from '@expo/vector-icons';

import { BindSpoolSheet } from '@/components/bind-spool-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Chip, PrimaryButton } from '@/components/ui';
import { ACCENT } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import * as repo from '@/db/repository';
import { useDb } from '@/hooks/use-db';
import { useLabelTemplates } from '@/hooks/use-data';
import type { LabelTemplate, MarkerType } from '@/types';

type LabelFormat = 'qr' | 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8';

const FORMAT_LABELS: Record<LabelFormat, string> = {
  qr: 'QR 碼',
  CODE128: 'CODE128',
  CODE39: 'CODE39',
  EAN13: 'EAN13',
  EAN8: 'EAN8',
};

const ALL_FORMATS: LabelFormat[] = ['qr', 'CODE128', 'CODE39', 'EAN13', 'EAN8'];
const EXISTING_FORMATS: LabelFormat[] = ['qr', 'CODE128'];

// Lazy-load native modules
let _MediaLibrary: any = undefined;
function getMediaLibrary() {
  if (_MediaLibrary === undefined) {
    try { _MediaLibrary = require('expo-media-library'); } catch { _MediaLibrary = null; }
  }
  return _MediaLibrary;
}

let _Sharing: any = undefined;
function getSharing() {
  if (_Sharing === undefined) {
    try { _Sharing = require('expo-sharing'); } catch { _Sharing = null; }
  }
  return _Sharing;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function randomAlnum(len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)];
  return s;
}

function randomDigits(len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += String(Math.floor(Math.random() * 10));
  return s;
}

function eanCheckDigit(data: string, oddWeight: 1 | 3): string {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const d = Number(data[i]);
    const isOdd = i % 2 === 0;
    sum += d * (isOdd ? oddWeight : oddWeight === 1 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

function generateCode(format: LabelFormat): string {
  if (format === 'EAN13') {
    const first12 = randomDigits(12);
    return first12 + eanCheckDigit(first12, 1);
  }
  if (format === 'EAN8') {
    const first7 = randomDigits(7);
    return first7 + eanCheckDigit(first7, 3);
  }
  return 'FM-' + randomAlnum(10);
}

export default function LabelScreen() {
  const db = useDb();
  const theme = useTheme();
  const params = useLocalSearchParams<{ code?: string; type?: string }>();
  const isExisting = typeof params.code === 'string' && params.code.length > 0;
  const initialFormat: LabelFormat =
    isExisting && params.type === 'barcode' ? 'CODE128' : 'qr';

  const { templates, reload: reloadTemplates } = useLabelTemplates();

  const [format, setFormat] = useState<LabelFormat>(initialFormat);
  const [code, setCode] = useState<string>(params.code ?? generateCode('qr'));
  const [title, setTitle] = useState('FILAMENT');
  const [bindVisible, setBindVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const labelRef = useRef<View>(null);

  const formatOptions = isExisting ? EXISTING_FORMATS : ALL_FORMATS;

  // 初始化 title：優先取最近一次使用的範本
  useEffect(() => {
    if (templates.length > 0 && title === 'FILAMENT') {
      setTitle(templates[0].title);
    }
  }, [templates]);

  const switchFormat = (f: LabelFormat) => {
    setFormat(f);
    if (!isExisting) setCode(generateCode(f));
  };

  const saveTemplate = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    // 避免重複
    if (templates.some(t => t.title === trimmed)) return;
    await repo.createLabelTemplate(db, trimmed);
    reloadTemplates();
  };

  const deleteTemplate = (t: LabelTemplate) => {
    Alert.alert('刪除範本', `確定刪除「${t.title}」？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await repo.deleteLabelTemplate(db, t.id);
          reloadTemplates();
        },
      },
    ]);
  };

  const capture = async (): Promise<string | null> => {
    try {
      return await captureRef(labelRef, { format: 'png', quality: 1, result: 'tmpfile' });
    } catch {
      Alert.alert('失敗', '無法產生圖片');
      return null;
    }
  };

  const saveToPhotos = async () => {
    setSaving(true);
    try {
      const MediaLibrary = getMediaLibrary();
      if (!MediaLibrary) {
        Alert.alert('無法使用', '此功能需要原生模組，請使用 development build (npx expo run:ios / run:android)');
        return;
      }
      const uri = await capture();
      if (!uri) return;
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert('需要相簿權限', '請允許存取相簿以便存檔');
        return;
      }
      await MediaLibrary.Asset.create(uri);
      Alert.alert('已存到相簿', '可到相簿列印此標籤');
    } catch {
      Alert.alert('失敗', '無法存到相簿');
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    const Sharing = getSharing();
    if (!Sharing) {
      Alert.alert('無法使用', '此功能需要原生模組，請使用 development build (npx expo run:ios / run:android)');
      return;
    }
    const uri = await capture();
    if (!uri) return;
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: '分享標籤' });
      } else {
        Alert.alert('此裝置不支援分享');
      }
    } catch {
      // 使用者取消
    }
  };

  const onPickSpool = async (spoolId: string) => {
    const markerType: MarkerType = format === 'qr' ? 'qrcode' : 'barcode';
    const marker = await repo.createMarker(db, markerType, code, null);
    await repo.bindMarkerToSpool(db, marker.id, spoolId);
    setBindVisible(false);
    router.replace({ pathname: '/marker/[id]', params: { id: marker.id } });
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: isExisting ? '列印標籤' : '生成標籤' }} />
      <ScrollView contentContainerStyle={styles.content}>

        {/* 格式選擇 */}
        <View style={styles.modeRow}>
          {formatOptions.map((f) => (
            <Chip key={f} label={FORMAT_LABELS[f]} selected={format === f} onPress={() => switchFormat(f)} />
          ))}
        </View>

        {/* 標籤標題輸入 */}
        <View style={styles.titleRow}>
          <View style={[styles.titleInput, { backgroundColor: theme.backgroundElement }]}>
            <TextInput
              style={[styles.titleInputField, { color: theme.text }]}
              value={title}
              onChangeText={setTitle}
              placeholder="標籤標題"
              placeholderTextColor={theme.textSecondary}
              maxLength={30}
              autoCapitalize="characters"
              selectionColor={ACCENT}
            />
            <Pressable onPress={saveTemplate} hitSlop={8} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
              <Ionicons name="bookmark-outline" size={20} color={ACCENT} />
            </Pressable>
          </View>
        </View>

        {/* 範本選擇 */}
        {templates.length > 0 && (
          <View style={styles.templateRow}>
            {templates.map((t) => (
              <View key={t.id} style={styles.templateChipWrap}>
                <Chip
                  label={t.title}
                  selected={title === t.title}
                  onPress={() => setTitle(t.title)}
                />
                <Pressable
                  onPress={() => deleteTemplate(t)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.templateDelete, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="close-circle" size={14} color={theme.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* 標籤預覽 */}
        <View style={styles.labelStage}>
          <View ref={labelRef} collapsable={false} style={styles.label}>
            <Text style={styles.labelTitle}>{title || 'FILAMENT'}</Text>
            {format === 'qr' ? (
              <QRCode value={code} size={220} color="#000000" backgroundColor="#FFFFFF" ecl="H" />
            ) : (
              <Barcode
                value={code}
                format={format}
                width={format === 'EAN13' || format === 'EAN8' ? 1.2 : 1.6}
                height={80}
                maxWidth={260}
                lineColor="#000000"
                background="#FFFFFF"
                onError={() => Alert.alert('格式不符', '此代碼不適用於所選條碼格式')}
              />
            )}
            <Text style={styles.labelCode}>{code}</Text>
          </View>
        </View>

        <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
          存到相簿或分享後即可列印。掃描此碼會直接跳到綁定的耗材。
        </ThemedText>

        <View style={styles.actions}>
          <PrimaryButton title={saving ? '處理中…' : '存到相簿'} onPress={saveToPhotos} disabled={saving} />
          <PrimaryButton title="分享 / 列印" onPress={share} variant="ghost" />
          {!isExisting ? (
            <>
              <PrimaryButton title="重新產生" onPress={() => setCode(generateCode(format))} variant="ghost" />
              <PrimaryButton title="綁定到耗材" onPress={() => setBindVisible(true)} />
            </>
          ) : null}
        </View>
      </ScrollView>

      <BindSpoolSheet
        visible={bindVisible}
        onClose={() => setBindVisible(false)}
        onPick={onPickSpool}
        hint={'標籤碼：' + code}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  titleRow: {
    marginBottom: Spacing.two,
  },
  titleInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  titleInputField: {
    flex: 1,
    paddingVertical: Spacing.three,
    fontSize: 16,
    fontWeight: 600,
  },
  templateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginBottom: Spacing.three,
  },
  templateChipWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  templateDelete: {
    marginLeft: -4,
    marginTop: -10,
  },
  labelStage: {
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  label: {
    width: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#DDDDDD',
  },
  labelTitle: {
    color: '#000000',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 2,
  },
  labelCode: {
    color: '#000000',
    fontFamily: 'monospace',
    fontSize: 13,
    letterSpacing: 1,
  },
  hint: {
    textAlign: 'center',
    marginTop: Spacing.three,
    marginBottom: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
});