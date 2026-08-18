import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { SpoolAvatar } from '@/components/spool-avatar';
import { SpoolForm } from '@/components/spool-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  Card,
  NumberField,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  Sheet,
  TextField,
} from '@/components/ui';
import { remainingColor } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import * as repo from '@/db/repository';
import { useConsumptions, useSpool } from '@/hooks/use-data';
import { useDb } from '@/hooks/use-db';
import { formatDateTime, formatMoney, formatWeight, markerTypeLabel, percentRemaining } from '@/lib/utils';
import type { Marker, SpoolInput } from '@/types';

const STATUS_LABEL: Record<string, string> = {
  active: '使用中',
  empty: '已用完',
  archived: '已封存',
};

export default function SpoolDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const { spool, reload } = useSpool(id);
  const { consumptions, reload: reloadConsumptions } = useConsumptions(id);

  const [markers, setMarkers] = useState<Marker[]>([]);
  const [consumeVisible, setConsumeVisible] = useState(false);
  const [adjustVisible, setAdjustVisible] = useState(false);
  const [replaceVisible, setReplaceVisible] = useState(false);

  const [consumeGrams, setConsumeGrams] = useState<number | null>(null);
  const [consumeNote, setConsumeNote] = useState('');
  const [adjustGrams, setAdjustGrams] = useState<number | null>(null);
  const [adjustNote, setAdjustNote] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (spool) {
        repo.getActiveMarkersForSpool(db, spool.id).then(setMarkers);
      }
    }, [db, spool]),
  );

  if (!spool) {
    return <ThemedView style={styles.container} />;
  }

  const percent = percentRemaining(spool.remainingG, spool.netWeightG);
  const usedG = Math.max(0, spool.netWeightG - spool.remainingG);

  const openConsume = () => {
    setConsumeGrams(null);
    setConsumeNote('');
    setConsumeVisible(true);
  };

  const openAdjust = () => {
    setAdjustGrams(spool.remainingG);
    setAdjustNote('');
    setAdjustVisible(true);
  };

  const submitConsume = async () => {
    if (consumeGrams == null || consumeGrams <= 0) return;
    await repo.recordUsage(db, spool.id, consumeGrams, consumeNote.trim() || null);
    setConsumeVisible(false);
    reload();
    reloadConsumptions();
  };

  const submitAdjust = async () => {
    if (adjustGrams == null || adjustGrams < 0) return;
    await repo.adjustRemaining(db, spool.id, adjustGrams, adjustNote.trim() || null);
    setAdjustVisible(false);
    reload();
    reloadConsumptions();
  };

  const submitReplace = async (input: SpoolInput) => {
    const newSpool = await repo.replaceSpool(db, spool.id, input);
    setReplaceVisible(false);
    router.replace({ pathname: '/spool/[id]', params: { id: newSpool.id } });
  };

  const confirmDelete = () => {
    Alert.alert('刪除耗材', '刪除後無法復原，確定要刪除嗎？', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await repo.deleteSpool(db, spool.id);
          router.back();
        },
      },
    ]);
  };

  const confirmDeleteConsumption = (cid: string) => {
    Alert.alert('刪除記錄', '刪除此筆消耗/調整記錄？', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await repo.deleteConsumption(db, cid);
          reload();
          reloadConsumptions();
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.header}>
            <SpoolAvatar
              photoUri={spool.photoUri}
              colorHex={spool.colorHex}
              remainingG={spool.remainingG}
              netWeightG={spool.netWeightG}
              size={52}
            />
            <View style={styles.headerText}>
              <ThemedText type="subtitle" numberOfLines={2}>
                {spool.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {spool.material} · {spool.brand || '未填品牌'} · {spool.diameter}mm
              </ThemedText>
            </View>
            <View style={styles.statusBadge}>
              <ThemedText type="small" themeColor="textSecondary">
                {STATUS_LABEL[spool.status] ?? spool.status}
              </ThemedText>
            </View>
          </View>
        </Card>

        <Card style={styles.remainingCard}>
          <View style={styles.remainingHeader}>
            <ThemedText type="subtitle">{formatWeight(spool.remainingG)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {percent}%
            </ThemedText>
          </View>
          <ProgressBar percent={percent} color={remainingColor(percent)} height={12} />
          <View style={styles.remainingFooter}>
            <ThemedText type="small" themeColor="textSecondary">
              淨重 {formatWeight(spool.netWeightG)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              已使用 {formatWeight(usedG)}
            </ThemedText>
          </View>
        </Card>

        <Card>
          <View style={styles.detailRow}>
            <ThemedText type="small" themeColor="textSecondary">
              價格
            </ThemedText>
            <ThemedText type="small">{formatMoney(spool.price, spool.currency)}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <ThemedText type="small" themeColor="textSecondary">
              購入日期
            </ThemedText>
            <ThemedText type="small">{spool.purchaseDate || '—'}</ThemedText>
          </View>
          {spool.spoolWeightG != null ? (
            <View style={styles.detailRow}>
              <ThemedText type="small" themeColor="textSecondary">
                空盤重
              </ThemedText>
              <ThemedText type="small">{formatWeight(spool.spoolWeightG)}</ThemedText>
            </View>
          ) : null}
          {spool.notes ? (
            <View style={styles.detailRow}>
              <ThemedText type="small" themeColor="textSecondary">
                備註
              </ThemedText>
              <ThemedText type="small" style={styles.notesText}>
                {spool.notes}
              </ThemedText>
            </View>
          ) : null}
        </Card>

        <Card>
          <ThemedText type="smallBold" style={styles.sectionLabel}>
            識別標記
          </ThemedText>
          {markers.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              尚未綁定任何標記（到「掃描」頁綁定 NFC / 條碼 / QR）
            </ThemedText>
          ) : (
            markers.map((m) => (
              <Link key={m.id} href={{ pathname: '/marker/[id]', params: { id: m.id } }} asChild>
                <Pressable style={styles.tagRow}>
                  <View style={styles.tagLeft}>
                    <ThemedText type="smallBold">{markerTypeLabel(m.type)}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {m.label || m.code}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    查看 ›
                  </ThemedText>
                </Pressable>
              </Link>
            ))
          )}
        </Card>

        <SectionTitle>操作</SectionTitle>
        <View style={styles.actions}>
          <PrimaryButton title="記錄消耗" onPress={openConsume} />
          <PrimaryButton title="調整餘量" onPress={openAdjust} variant="ghost" />
          <PrimaryButton title="換新料" onPress={() => setReplaceVisible(true)} variant="ghost" />
          <Link href={{ pathname: '/spool/[id]/edit', params: { id: spool.id } }} asChild>
            <Pressable style={styles.editBtn}>
              <ThemedText type="small" style={styles.editText}>
                編輯
              </ThemedText>
            </Pressable>
          </Link>
          <PrimaryButton title="刪除" onPress={confirmDelete} variant="danger" />
        </View>

        <SectionTitle>消耗 / 調整記錄</SectionTitle>
        {consumptions.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.noRecord}>
            尚無記錄
          </ThemedText>
        ) : (
          consumptions.map((c) => (
            <Card key={c.id} style={styles.consumptionRow}>
              <View style={styles.consumptionLeft}>
                <ThemedText type="smallBold">
                  {c.kind === 'usage' ? '−' + formatWeight(c.grams) : '→ ' + formatWeight(c.grams)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {c.kind === 'usage' ? '打印消耗' : '手動調整'}
                  {c.note ? ' · ' + c.note : ''}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDateTime(c.recordedAt)}
                </ThemedText>
              </View>
              <Pressable onPress={() => confirmDeleteConsumption(c.id)} hitSlop={8}>
                <ThemedText type="small" style={styles.deleteText}>
                  刪除
                </ThemedText>
              </Pressable>
            </Card>
          ))
        )}
      </ScrollView>

      {/* 記錄消耗 */}
      <Sheet visible={consumeVisible} title="記錄消耗" onClose={() => setConsumeVisible(false)}>
        <NumberField label="消耗克數" value={consumeGrams} onChange={setConsumeGrams} suffix="g" placeholder="例如 158" />
        <TextField label="備註（選填）" value={consumeNote} onChangeText={setConsumeNote} placeholder="打印物件名稱" />
        <PrimaryButton title="確認扣減" onPress={submitConsume} disabled={consumeGrams == null || consumeGrams <= 0} />
      </Sheet>

      {/* 調整餘量 */}
      <Sheet visible={adjustVisible} title="調整餘量" onClose={() => setAdjustVisible(false)}>
        <NumberField label="目前剩餘（克）" value={adjustGrams} onChange={setAdjustGrams} suffix="g" />
        <TextField label="備註（選填）" value={adjustNote} onChangeText={setAdjustNote} placeholder="例如：上秤校正" />
        <PrimaryButton title="確認調整" onPress={submitAdjust} disabled={adjustGrams == null || adjustGrams < 0} />
      </Sheet>

      {/* 換新料 */}
      <Modal visible={replaceVisible} animationType="slide" onRequestClose={() => setReplaceVisible(false)}>
        <ThemedView style={styles.container}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setReplaceVisible(false)} hitSlop={8}>
              <ThemedText type="small" style={styles.editText}>
                取消
              </ThemedText>
            </Pressable>
            <ThemedText type="smallBold">換新料（舊料將標記為已用完）</ThemedText>
            <View style={styles.headerSpacer} />
          </View>
          <SpoolForm submitLabel="確認換料" onSubmit={submitReplace} />
        </ThemedView>
      </Modal>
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
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  headerText: {
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  remainingCard: {
    gap: Spacing.two,
  },
  remainingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  remainingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  notesText: {
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: Spacing.three,
  },
  tagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagLeft: {
    gap: Spacing.half,
  },
  sectionLabel: {
    marginBottom: Spacing.two,
  },
  actions: {
    gap: Spacing.two,
  },
  editBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderWidth: 1,
    borderColor: '#208AEF',
    borderRadius: Spacing.two,
  },
  editText: {
    color: '#208AEF',
  },
  noRecord: {
    marginBottom: Spacing.three,
  },
  consumptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  consumptionLeft: {
    flex: 1,
    gap: Spacing.half,
  },
  deleteText: {
    color: '#E53935',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  headerSpacer: {
    width: 32,
  },
});
