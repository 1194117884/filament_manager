import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Card, ColorSwatch, Sheet } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useSpools } from '@/hooks/use-data';
import { formatWeight } from '@/lib/utils';

export function BindSpoolSheet({
  visible,
  onClose,
  onPick,
  hint,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (spoolId: string) => void;
  hint?: string | null;
}) {
  const { spools } = useSpools('active');
  return (
    <Sheet visible={visible} title="綁定到耗材" onClose={onClose}>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.hint} numberOfLines={1}>
          {hint}
        </ThemedText>
      ) : null}
      {spools.length === 0 ? (
        <View style={styles.empty}>
          <ThemedText type="small" themeColor="textSecondary">
            還沒有使用中的耗材
          </ThemedText>
          <Link href="/spool/new" asChild>
            <Pressable onPress={onClose}>
              <ThemedText type="linkPrimary">＋ 先新增一捲耗材</ThemedText>
            </Pressable>
          </Link>
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {spools.map((s) => (
            <Pressable key={s.id} onPress={() => onPick(s.id)} style={({ pressed }) => pressed && styles.pressed}>
              <Card style={styles.row}>
                <ColorSwatch hex={s.colorHex} size={26} />
                <View style={styles.info}>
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
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: {
    marginBottom: Spacing.two,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.four,
  },
  list: {
    maxHeight: 360,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  info: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
