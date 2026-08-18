import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Link, router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ColorSwatch, PrimaryButton, Sheet } from '@/components/ui';
import { useFarmSettings, useMarkers, useStats } from '@/hooks/use-data';
import { useDb } from '@/hooks/use-db';
import * as repo from '@/db/repository';
import { ACCENT, DANGER } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatWeight, markerTypeLabel } from '@/lib/utils';

// ---------------------------------------------------------------------------
// 設定行
// ---------------------------------------------------------------------------

function Row({
  icon,
  iconColor = ACCENT,
  label,
  detail,
  onPress,
  danger = false,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  label: string;
  detail?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const theme = useTheme();
  const labelColor = danger ? DANGER : theme.text;

  const inner = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }]}>
      <Ionicons name={icon} size={22} color={iconColor} style={styles.rowIcon} />
      <ThemedText style={[styles.rowLabel, { color: labelColor }]}>{label}</ThemedText>
      <View style={styles.rowRight}>
        {detail ? <ThemedText type="small" themeColor="textSecondary">{detail}</ThemedText> : null}
        <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
      </View>
    </View>
  );

  if (onPress) {
    return <Pressable onPress={onPress}>{inner}</Pressable>;
  }
  return inner;
}

// ---------------------------------------------------------------------------
// 主畫面
// ---------------------------------------------------------------------------

export default function SettingsScreen() {
  const db = useDb();
  const theme = useTheme();
  const { stats } = useStats();
  const { markers, reload: reloadMarkers } = useMarkers();
  const { farm, reload: reloadFarm } = useFarmSettings();

  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhoto, setEditPhoto] = useState<string | null>(null);

  const exportData = async () => {
    const data = await repo.exportBackup(db);
    try {
      await Share.share({ title: '耗材備份', message: JSON.stringify(data, null, 2) });
    } catch {}
  };

  const loadDemo = () => {
    Alert.alert('載入範例資料', '會在現有資料上新增示範耗材與標記，確定？', [
      { text: '取消', style: 'cancel' },
      {
        text: '載入',
        onPress: async () => {
          await repo.seedDemoData(db);
          reloadMarkers();
        },
      },
    ]);
  };

  const clearAll = () => {
    Alert.alert('清空所有資料', '此操作不可復原，確定清空？', [
      { text: '取消', style: 'cancel' },
      { text: '清空', style: 'destructive', onPress: async () => { await repo.clearAllData(db); reloadMarkers(); } },
    ]);
  };

  const openEdit = () => {
    if (!farm) return;
    setEditName(farm.name);
    setEditPhoto(farm.photoUri);
    setEditVisible(true);
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setEditPhoto(res.assets[0].uri);
    }
  };

  const saveFarm = async () => {
    const name = editName.trim() || '我的打印農場';
    await repo.updateFarmSettings(db, name, editPhoto);
    setEditVisible(false);
    reloadFarm();
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* ---- 農場概況 ---- */}
        <Pressable onPress={openEdit}>
          <View style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                {farm?.photoUri ? (
                  <Image source={{ uri: farm.photoUri }} style={styles.avatarImg} contentFit="cover" />
                ) : (
                  <Ionicons name="cube" size={28} color="#FFF" />
                )}
              </View>
              <View style={styles.profileInfo}>
                <ThemedText style={styles.profileName}>
                  {farm?.name ?? '我的打印農場'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {stats ? `${stats.activeSpools} 卷使用中 · ${stats.totalSpools} 卷總計 · 剩餘 ${formatWeight(stats.totalRemainingG)}` : '載入中…'}
                </ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
            </View>
          </View>
        </Pressable>

        {/* ---- 工具 ---- */}
        <View style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
          <Row
            icon="qr-code-outline"
            label="生成標籤"
            detail="QR / 條碼"
            onPress={() => router.push('/label')}
          />
          <Row
            icon="pricetags-outline"
            iconColor="#FB8C00"
            label="識別標記"
            detail={`${markers.length} 個`}
            last
          />
          {markers.length > 0 && (
            <View style={[styles.subList, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
              {markers.map((m, i) => (
                <Link key={m.id} href={{ pathname: '/marker/[id]', params: { id: m.id } }} asChild>
                  <Pressable>
                    <View style={[styles.subRow, i < markers.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }]}>
                      <Ionicons
                        name={m.type === 'nfc' ? 'radio' : m.type === 'qrcode' ? 'qr-code' : 'barcode'}
                        size={16}
                        color={ACCENT}
                        style={styles.subIcon}
                      />
                      <ThemedText type="small" style={styles.subLabel}>
                        {m.label || '（未命名）'}
                      </ThemedText>
                      <View style={styles.rowRight}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {markerTypeLabel(m.type)} · {m.activeSpoolName || '未綁定'}
                        </ThemedText>
                        {m.activeSpoolColorHex ? <ColorSwatch hex={m.activeSpoolColorHex} size={14} /> : null}
                        <Ionicons name="chevron-forward" size={12} color={theme.textSecondary} />
                      </View>
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          )}
        </View>

        {/* ---- 資料 ---- */}
        <View style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
          <Row
            icon="cloud-upload-outline"
            iconColor="#43A047"
            label="匯出備份"
            detail="JSON"
            onPress={exportData}
          />
          <Row
            icon="flask-outline"
            iconColor="#FB8C00"
            label="載入範例資料"
            onPress={loadDemo}
          />
          <Row
            icon="trash-outline"
            iconColor={DANGER}
            label="清空所有資料"
            danger
            last
            onPress={clearAll}
          />
        </View>

        {/* ---- 使用說明 ---- */}
        <View style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.guide, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }]}>
            <Ionicons name="add-circle-outline" size={22} color={ACCENT} style={styles.rowIcon} />
            <View style={styles.guideText}>
              <ThemedText type="small">新增耗材</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">記錄品牌、材質、顏色、淨重、價格</ThemedText>
            </View>
          </View>
          <View style={[styles.guide, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }]}>
            <Ionicons name="scale-outline" size={22} color={ACCENT} style={styles.rowIcon} />
            <View style={styles.guideText}>
              <ThemedText type="small">記錄消耗</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">打印後填入克數，系統自動計算剩餘</ThemedText>
            </View>
          </View>
          <View style={[styles.guide, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }]}>
            <Ionicons name="link-outline" size={22} color={ACCENT} style={styles.rowIcon} />
            <View style={styles.guideText}>
              <ThemedText type="small">綁定標記</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">點首頁 ＋ 選 NFC 或掃碼，掃描後綁定耗材</ThemedText>
            </View>
          </View>
          <View style={styles.guide}>
            <Ionicons name="swap-horizontal-outline" size={22} color={ACCENT} style={styles.rowIcon} />
            <View style={styles.guideText}>
              <ThemedText type="small">換新料</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">舊耗材標記自動改綁到新耗材，歷史保留</ThemedText>
            </View>
          </View>
        </View>

        <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
          Filament Manager · 打印農場助手
        </ThemedText>
      </ScrollView>

      {/* 編輯農場 Sheet */}
      <Sheet visible={editVisible} title="編輯農場" onClose={() => setEditVisible(false)}>
        <Pressable onPress={pickPhoto} style={styles.editPhotoWrap}>
          <View style={[styles.editAvatar, { backgroundColor: ACCENT }]}>
            {editPhoto ? (
              <Image source={{ uri: editPhoto }} style={styles.editAvatarImg} contentFit="cover" />
            ) : (
              <Ionicons name="cube" size={32} color="#FFF" />
            )}
          </View>
          <ThemedText type="small" style={styles.editPhotoHint}>點擊更換頭像</ThemedText>
        </Pressable>

        <View style={[styles.editInput, { backgroundColor: theme.backgroundElement }]}>
          <TextInput
            style={[styles.editInputField, { color: theme.text }]}
            value={editName}
            onChangeText={setEditName}
            placeholder="農場名稱"
            placeholderTextColor={theme.textSecondary}
            maxLength={20}
            selectionColor={ACCENT}
          />
        </View>

        <PrimaryButton title="儲存" onPress={saveFarm} />
      </Sheet>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },

  // 概況
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 600,
  },

  // 分組
  group: {
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },

  // 設定行
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  rowIcon: {
    width: 24,
    textAlign: 'center',
  },
  rowLabel: {
    fontSize: 16,
    flex: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },

  // 標記子列表
  subList: {
    paddingLeft: 56,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: Spacing.three,
    gap: Spacing.two,
  },
  subIcon: {
    width: 20,
    textAlign: 'center',
  },
  subLabel: {
    flex: 1,
  },

  // 使用說明
  guide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  guideText: {
    flex: 1,
    gap: 2,
  },

  // 編輯農場
  editPhotoWrap: {
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  editAvatar: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: Spacing.two,
  },
  editAvatarImg: {
    width: '100%',
    height: '100%',
  },
  editPhotoHint: {
    color: ACCENT,
  },
  editInput: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.three,
  },
  editInputField: {
    paddingVertical: Spacing.three,
    fontSize: 16,
  },

  // 頁尾
  footer: {
    textAlign: 'center',
    marginTop: Spacing.three,
  },
});