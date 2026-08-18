import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';

import { SpoolCard } from '@/components/spool-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Chip, EmptyState } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useSpools } from '@/hooks/use-data';
import { formatWeight } from '@/lib/utils';
import type { SpoolStatus } from '@/types';

const FILTERS: { key: SpoolStatus | 'all'; label: string }[] = [
  { key: 'active', label: '使用中' },
  { key: 'empty', label: '已用完' },
  { key: 'all', label: '全部' },
];

export default function SpoolListScreen() {
  const [filter, setFilter] = useState<SpoolStatus | 'all'>('active');
  const { spools, loading } = useSpools(filter === 'all' ? undefined : filter);

  const totalRemaining = spools.reduce((acc, s) => acc + s.remainingG, 0);

  return (
    <ThemedView style={styles.container}>
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>

      {!loading && spools.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.summary}>
          共 {spools.length} 卷 · 剩餘 {formatWeight(totalRemaining)}
        </ThemedText>
      ) : null}

      <FlatList
        data={spools}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SpoolCard spool={item} />}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              title="還沒有耗材"
              subtitle="點右上角 ＋ 新增第一捲耗材"
              action={
                <Link href="/spool/new" asChild>
                  <ThemedText type="linkPrimary">＋ 新增耗材</ThemedText>
                </Link>
              }
            />
          )
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filters: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  summary: {
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    flexGrow: 1,
  },
  sep: {
    height: Spacing.two,
  },
});
