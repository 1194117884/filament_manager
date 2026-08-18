import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, ColorSwatch, PrimaryButton, SectionTitle, Sheet, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import * as repo from '@/db/repository';
import { useMarker, useSpools } from '@/hooks/use-data';
import { useDb } from '@/hooks/use-db';
import { formatDateTime, formatWeight, markerTypeLabel } from '@/lib/utils';

export default function MarkerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const { marker, reload } = useMarker(id);
  const { spools: activeSpools } = useSpools('active');
  const [editVisible, setEditVisible] = useState(false);
  const [rebindVisible, setRebindVisible] = useState(false);
  const [label, setLabel] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (marker) setLabel(marker.label ?? '');
    }, [marker]),
  );

  if (!marker) {
    return <ThemedView style={styles.container} />;
  }

  const saveLabel = async () => {
    await repo.updateMarkerLabel(db, marker.id, label.trim() || null);
    setEditVisible(false);
    reload();
  };

  const rebind = async (spoolId: string) => {
    await repo.bindMarkerToSpool(db, marker.id, spoolId);
    setRebindVisible(false);
    reload();
  };

  const unbind = () => {
    Alert.alert('解除綁定', '解除此標記目前綁定的耗材？', [
      { text: '取消', style: 'cancel' },
      {
        text: '解除',
        style: 'destructive',
        onPress: async () => {
          await repo.unbindMarker(db, marker.id);
          reload();
        },
      },
    ]);
  };

  const removeMarker = () => {
    Alert.alert('刪除標記', '刪除此標記與其所有綁定歷史？', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await repo.deleteMarker(db, marker.id);
          router.back();
        },
      },
    ]);
  };

  const activeBinding = marker.bindings.find((b) => b.unboundAt == null);

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.gap}>
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              類型
            </ThemedText>
            <ThemedText type="smallBold">{markerTypeLabel(marker.type)}</ThemedText>
          </View>
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              識別碼
            </ThemedText>
            <ThemedText type="small" style={styles.mono} numberOfLines={2}>
              {marker.code}
            </ThemedText>
          </View>
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              名稱
            </ThemedText>
            <ThemedText type="small">{marker.label || '（未命名）'}</ThemedText>
          </View>
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              建立時間
            </ThemedText>
            <ThemedText type="small">{formatDateTime(marker.createdAt)}</ThemedText>
          </View>
        </Card>

        <SectionTitle>目前綁定</SectionTitle>
        {activeBinding ? (
          <Link href={{ pathname: '/spool/[id]', params: { id: activeBinding.spoolId } }} asChild>
            <Pressable>
              <Card style={styles.activeCard}>
                <ColorSwatch hex={activeBinding.spoolColorHex} size={28} />
                <View style={styles.activeInfo}>
                  <ThemedText type="smallBold">{activeBinding.spoolName}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {activeBinding.spoolMaterial} · 自 {formatDateTime(activeBinding.boundAt)}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  查看 ›
                </ThemedText>
              </Card>
            </Pressable>
          </Link>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            目前未綁定任何耗材
          </ThemedText>
        )}

        <View style={styles.actions}>
          <PrimaryButton
            title="列印標籤"
            onPress={() => router.push({ pathname: '/label', params: { code: marker.code, type: marker.type } })}
          />
          <PrimaryButton title="重新綁定到耗材" onPress={() => setRebindVisible(true)} />
          <PrimaryButton title="編輯名稱" onPress={() => setEditVisible(true)} variant="ghost" />
          {activeBinding ? <PrimaryButton title="解除綁定" onPress={unbind} variant="ghost" /> : null}
          <PrimaryButton title="刪除標記" onPress={removeMarker} variant="danger" />
        </View>

        <SectionTitle>綁定歷史</SectionTitle>
        {marker.bindings.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            尚無綁定記錄
          </ThemedText>
        ) : (
          marker.bindings.map((b) => (
            <Card key={b.id} style={styles.historyRow}>
              <ColorSwatch hex={b.spoolColorHex} size={22} />
              <View style={styles.historyInfo}>
                <ThemedText type="smallBold">{b.spoolName}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {b.spoolMaterial}
                  {b.spoolColorName ? ' · ' + b.spoolColorName : ''}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDateTime(b.boundAt)} → {b.unboundAt ? formatDateTime(b.unboundAt) : '現在'}
                </ThemedText>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Sheet visible={editVisible} title="編輯標記名稱" onClose={() => setEditVisible(false)}>
        <TextField label="名稱" value={label} onChangeText={setLabel} placeholder="例如：AMS 槽位 1" />
        <PrimaryButton title="儲存" onPress={saveLabel} />
      </Sheet>

      <Sheet visible={rebindVisible} title="綁定到耗材" onClose={() => setRebindVisible(false)}>
        <ScrollView style={styles.pickerList}>
          {activeSpools.map((s) => (
            <Pressable key={s.id} onPress={() => rebind(s.id)} style={({ pressed }) => pressed && styles.pressed}>
              <Card style={styles.pickerRow}>
                <ColorSwatch hex={s.colorHex} size={26} />
                <View style={styles.activeInfo}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {s.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {s.material} · 剩餘 {formatWeight(s.remainingG)}
                  </ThemedText>
                </View>
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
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
  gap: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: 12,
    flexShrink: 1,
    textAlign: 'right',
  },
  activeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  activeInfo: {
    flex: 1,
  },
  actions: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  historyRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  historyInfo: {
    flex: 1,
  },
  pickerList: {
    maxHeight: 360,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
});
