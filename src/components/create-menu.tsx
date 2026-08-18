import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface Action {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

interface MenuAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 選單寬度 */
const MENU_WIDTH = 190;

export function CreateMenu({
  visible,
  onClose,
  anchor,
}: {
  visible: boolean;
  onClose: () => void;
  anchor: MenuAnchor | null;
}) {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const actions: Action[] = [
    {
      key: 'manual',
      icon: 'create-outline',
      label: '手動新增',
      onPress: () => {
        onClose();
        router.push('/spool/new');
      },
    },
    {
      key: 'code',
      icon: 'qr-code-outline',
      label: '掃描條碼/QR',
      onPress: () => {
        onClose();
        router.push({ pathname: '/scan', params: { mode: 'code' } });
      },
    },
    {
      key: 'nfc',
      icon: 'radio-outline',
      label: 'NFC 拍標籤',
      onPress: () => {
        onClose();
        router.push({ pathname: '/scan', params: { mode: 'nfc' } });
      },
    },
  ];

  // 根據按鈕位置計算選單位置
  const top = anchor ? anchor.y + anchor.height + 4 : 0;
  // 選單右邊緣對齊按鈕右邊緣，但不超出螢幕
  const right = anchor ? Math.max(Spacing.three, screenWidth - (anchor.x + anchor.width)) : Spacing.three;
  // 箭頭對齊按鈕水平中心
  const arrowRight = anchor ? screenWidth - (anchor.x + anchor.width / 2) - right : MENU_WIDTH / 2 - 8;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={[styles.menuWrapper, { top, right }]}>
          {/* 對話框箭頭 — 對齊 "+" 按鈕中心 */}
          <View style={[styles.arrowRow, { paddingRight: arrowRight }]}>
            <View
              style={[
                styles.arrow,
                { borderBottomColor: theme.backgroundElement },
              ]}
            />
          </View>

          {/* 選單內容 */}
          <View style={[styles.menu, { backgroundColor: theme.backgroundElement }]}>
            {actions.map((action) => (
              <Pressable
                key={action.key}
                style={({ pressed }) => [
                  styles.actionRow,
                  { opacity: pressed ? 0.6 : 1 },
                ]}
                onPress={action.onPress}
              >
                <Ionicons name={action.icon} size={22} color={ACCENT} />
                <ThemedText style={styles.actionLabel}>{action.label}</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  menuWrapper: {
    position: 'absolute',
  },
  arrowRow: {
    alignItems: 'flex-end',
  },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  menu: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.one,
    width: MENU_WIDTH,
    // 陰影
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  actionLabel: {
    fontSize: 16,
  },
});