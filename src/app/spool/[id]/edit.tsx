import { router, useLocalSearchParams } from 'expo-router';

import { SpoolForm } from '@/components/spool-form';
import { ThemedView } from '@/components/themed-view';
import * as repo from '@/db/repository';
import { useDb } from '@/hooks/use-db';
import { useSpool } from '@/hooks/use-data';
import type { SpoolInput } from '@/types';

export default function EditSpoolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const { spool } = useSpool(id);

  if (!spool) {
    return <ThemedView style={{ flex: 1 }} />;
  }

  const initial: SpoolInput = {
    name: spool.name,
    brand: spool.brand,
    material: spool.material,
    colorName: spool.colorName,
    colorHex: spool.colorHex,
    diameter: spool.diameter,
    netWeightG: spool.netWeightG,
    spoolWeightG: spool.spoolWeightG,
    price: spool.price,
    currency: spool.currency,
    purchaseDate: spool.purchaseDate,
    notes: spool.notes,
    photoUri: spool.photoUri,
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <SpoolForm
        initial={initial}
        submitLabel="儲存修改"
        onSubmit={async (input) => {
          await repo.updateSpool(db, id, input);
          router.back();
        }}
      />
    </ThemedView>
  );
}
