import { Pressable, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';

import { SpoolAvatar } from '@/components/spool-avatar';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { remainingColor } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { formatMoney, formatWeight, percentRemaining } from '@/lib/utils';
import type { Spool } from '@/types';

export function SpoolCard({ spool }: { spool: Spool }) {
  const percent = percentRemaining(spool.remainingG, spool.netWeightG);

  return (
    <Link href={{ pathname: '/spool/[id]', params: { id: spool.id } }} asChild>
      <Pressable style={({ pressed }) => pressed && styles.pressed}>
        <Card style={styles.card}>
          <View style={styles.header}>
            <SpoolAvatar
              photoUri={spool.photoUri}
              colorHex={spool.colorHex}
              remainingG={spool.remainingG}
              netWeightG={spool.netWeightG}
              size={44}
            />
            <View style={styles.titleWrap}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {spool.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {spool.material} · {spool.brand || '未填品牌'}
              </ThemedText>
            </View>
            <View style={styles.right}>
              <ThemedText type="smallBold">{formatWeight(spool.remainingG)}</ThemedText>
              <ThemedText type="small" style={{ color: remainingColor(percent) }}>
                {percent}%
              </ThemedText>
            </View>
          </View>
          <View style={styles.footer}>
            <ThemedText type="small" themeColor="textSecondary">
              總重 {formatWeight(spool.netWeightG)} · {spool.diameter}mm
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatMoney(spool.price, spool.currency)}
            </ThemedText>
          </View>
        </Card>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  card: {
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  titleWrap: {
    flex: 1,
  },
  right: {
    alignItems: 'flex-end',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});