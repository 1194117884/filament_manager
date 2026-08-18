import { useSQLiteContext } from 'expo-sqlite';

/** 取得 SQLiteProvider 提供的資料庫實例 */
export function useDb() {
  return useSQLiteContext();
}
