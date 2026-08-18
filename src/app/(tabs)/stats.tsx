import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, Chip, ColorSwatch, EmptyState, ProgressBar, SectionTitle } from '@/components/ui';
import { ACCENT } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { useConsumptionHistory, useStats } from '@/hooks/use-data';
import {
  formatMoney,
  formatWeight,
  getDateRange,
  groupConsumptionsByDate,
  type DateRangePreset,
} from '@/lib/utils';

const PRESETS: { key: DateRangePreset; label: string }[] = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本週' },
  { key: 'month', label: '本月' },
  { key: 'year', label: '今年' },
];

export default function StatsScreen() {
  const { stats } = useStats();
  const [rangePreset, setRangePreset] = useState<DateRangePreset>('week');
  const { start, end } = getDateRange(rangePreset);
  const { consumptions } = useConsumptionHistory(start, end);

  if (!stats) {
    return <ThemedView style={styles.container} />;
  }

  const hasData = stats.totalSpools > 0;

  const totalUsage = consumptions
    .filter((c) => c.kind === 'usage')
    .reduce((acc, c) => acc + c.grams, 0);
  const totalAdjust = consumptions
    .filter((c) => c.kind === 'adjust')
    .reduce((acc, c) => acc + c.grams, 0);
  const grouped = groupConsumptionsByDate(consumptions, rangePreset);

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* 總覽 */}
        <View style={styles.grid}>
          <Card style={styles.statCard}>
            <ThemedText type="subtitle">{formatMoney(stats.totalSpent)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              總花費（{stats.totalSpools} 卷）
            </ThemedText>
          </Card>
          <Card style={styles.statCard}>
            <ThemedText type="subtitle">{formatWeight(stats.totalRemainingG)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              剩餘耗材（{stats.activeSpools} 卷使用中）
            </ThemedText>
          </Card>
          <Card style={styles.statCard}>
            <ThemedText type="subtitle">{formatMoney(stats.estimatedValueG)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              剩餘估算價值
            </ThemedText>
          </Card>
          <Card style={styles.statCard}>
            <ThemedText type="subtitle">{stats.emptySpools}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              已用完卷數
            </ThemedText>
          </Card>
        </View>

        {!hasData ? (
          <EmptyState title="尚無統計資料" subtitle="新增耗材並記錄價格後，這裡會顯示花費統計" />
        ) : (
          <>
            {/* 顏色分佈 */}
            {stats.byColor.length > 0 && (
              <>
                <SectionTitle>顏色分佈</SectionTitle>
                <View style={styles.colorGrid}>
                  {stats.byColor.map((c) => (
                    <View key={c.colorName} style={styles.colorItem}>
                      <ColorSwatch hex={c.colorHex} size={36} />
                      <ThemedText type="small" numberOfLines={1} style={styles.colorName}>
                        {c.colorName}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {c.count} 卷
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatWeight(c.remainingG)}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </>
            )}

            {/* 依材質 */}
            <SectionTitle>依材質</SectionTitle>
            {stats.byMaterial.map((m) => (
              <Card key={m.material} style={styles.barCard}>
                <View style={styles.barHeader}>
                  <ThemedText type="smallBold">{m.material}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {m.count} 卷 · {formatWeight(m.remainingG)} · {formatMoney(m.spent)}
                  </ThemedText>
                </View>
                <ProgressBar
                  percent={stats.totalSpent > 0 ? (m.spent / stats.totalSpent) * 100 : 0}
                  color={ACCENT}
                />
              </Card>
            ))}

            {/* 依品牌 */}
            <SectionTitle>依品牌</SectionTitle>
            {stats.byBrand.map((b) => (
              <Card key={b.brand} style={styles.brandRow}>
                <ThemedText type="small">{b.brand}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {b.count} 卷 · {formatMoney(b.spent)}
                </ThemedText>
              </Card>
            ))}

            {/* ================================================================ */}
            {/*  消耗記錄                                                        */}
            {/* ================================================================ */}
            <SectionTitle>消耗記錄</SectionTitle>

            {/* 時間範圍選擇 */}
            <View style={styles.rangeRow}>
              {PRESETS.map((p) => (
                <Chip
                  key={p.key}
                  label={p.label}
                  selected={rangePreset === p.key}
                  onPress={() => setRangePreset(p.key)}
                />
              ))}
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={styles.rangeHint}>
              {start} ~ {end}
            </ThemedText>

            {/* 摘要 */}
            <View style={styles.summaryRow}>
              <Card style={styles.summaryCard}>
                <ThemedText style={styles.summaryValue}>{formatWeight(totalUsage)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">消耗總量</ThemedText>
              </Card>
              <Card style={styles.summaryCard}>
                <ThemedText style={styles.summaryValue}>{consumptions.length}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">記錄筆數</ThemedText>
              </Card>
            </View>

            {/* 記錄列表 */}
            {consumptions.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.noRecord}>
                此區間尚無消耗記錄
              </ThemedText>
            ) : (
              Array.from(grouped.entries()).map(([dateKey, items]) => (
                <View key={dateKey}>
                  <ThemedText type="smallBold" style={styles.groupLabel}>
                    {dateKey}
                  </ThemedText>
                  {items.map((c) => (
                    <Card key={c.id} style={styles.consumptionRow}>
                      <View style={styles.consumptionLeft}>
                        <View style={styles.consumptionHeader}>
                          <ColorSwatch hex={c.spoolColorHex} size={14} />
                          <ThemedText type="small" numberOfLines={1} style={styles.consumptionSpool}>
                            {c.spoolName}
                          </ThemedText>
                        </View>
                        <ThemedText type="small" themeColor="textSecondary">
                          {c.spoolMaterial}
                          {c.note ? ' · ' + c.note : ''}
                        </ThemedText>
                      </View>
                      <ThemedText
                        type="smallBold"
                        style={{ color: c.kind === 'usage' ? '#E53935' : '#43A047' }}
                      >
                        {c.kind === 'usage' ? '−' : '+'}{formatWeight(c.grams)}
                      </ThemedText>
                    </Card>
                  ))}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: Spacing.one,
  },
  // 顏色分佈
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  colorItem: {
    width: 72,
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  colorName: {
    textAlign: 'center',
    maxWidth: 72,
  },
  // 材質 / 品牌
  barCard: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  // 消耗記錄
  rangeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  rangeHint: {
    marginBottom: Spacing.three,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 700,
  },
  noRecord: {
    marginBottom: Spacing.three,
  },
  groupLabel: {
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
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
  consumptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  consumptionSpool: {
    flex: 1,
  },
});