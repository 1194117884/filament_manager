import { router } from 'expo-router';

import { SpoolForm } from '@/components/spool-form';
import { ThemedView } from '@/components/themed-view';
import * as repo from '@/db/repository';
import { useDb } from '@/hooks/use-db';

export default function NewSpoolScreen() {
  const db = useDb();
  return (
    <ThemedView style={{ flex: 1 }}>
      <SpoolForm
        submitLabel="新增耗材"
        onSubmit={async (input) => {
          await repo.createSpool(db, input);
          router.back();
        }}
      />
    </ThemedView>
  );
}
