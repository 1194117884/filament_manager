import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

import { initDatabase } from '@/db';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="filament.db" onInit={initDatabase}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="spool/new" options={{ title: '新增耗材', presentation: 'modal' }} />
          <Stack.Screen name="spool/[id]" options={{ title: '耗材詳情' }} />
          <Stack.Screen name="spool/[id]/edit" options={{ title: '編輯耗材' }} />
          <Stack.Screen name="marker/[id]" options={{ title: '識別標記' }} />
          <Stack.Screen name="label" options={{ title: '生成標籤' }} />
          <Stack.Screen name="scan" options={{ title: '掃描', presentation: 'modal' }} />
        </Stack>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
