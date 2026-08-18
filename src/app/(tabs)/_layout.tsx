import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { CreateMenu } from '@/components/create-menu';
import { ACCENT } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';

interface MenuAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function TabsLayout() {
  const theme = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const addBtnRef = useRef<View>(null);

  const handleAddPress = () => {
    // 測量 "+" 按鈕在螢幕上的實際位置
    (addBtnRef.current as any)?.measureInWindow?.((x: number, y: number, width: number, height: number) => {
      setMenuAnchor({ x, y, width, height });
      setMenuVisible(true);
    });
  };

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: ACCENT,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarStyle: { backgroundColor: theme.background },
          headerStyle: { backgroundColor: theme.background },
          headerTitleStyle: { color: theme.text },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: '耗材',
            tabBarIcon: ({ color, size }) => <Ionicons name="cube-outline" size={size} color={color} />,
            headerRight: () => (
              <Pressable
                ref={addBtnRef}
                hitSlop={12}
                style={{ paddingHorizontal: 16 }}
                onPress={handleAddPress}>
                <Ionicons name="add" size={28} color={ACCENT} />
              </Pressable>
            ),
          }}
        />
        <Tabs.Screen
          name="stats"
          options={{
            title: '統計',
            tabBarIcon: ({ color, size }) => <Ionicons name="pie-chart-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: '設定',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />,
          }}
        />
      </Tabs>

      <CreateMenu
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        anchor={menuAnchor}
      />
    </>
  );
}