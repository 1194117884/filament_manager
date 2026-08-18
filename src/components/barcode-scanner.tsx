import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from 'expo-camera';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton } from '@/components/ui';

const BARCODE_TYPES: BarcodeType[] = [
  'qr',
  'code128',
  'code39',
  'code93',
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'itf14',
  'codabar',
  'datamatrix',
  'pdf417',
  'aztec',
];

export function BarcodeScanner({ onScanned }: { onScanned: (data: string, type: string) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const handled = useRef(false);

  if (!permission) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText themeColor="textSecondary">載入相機…</ThemedText>
      </ThemedView>
    );
  }

  if (!permission.granted) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          需要相機權限才能掃描條碼 / QR
        </ThemedText>
        <PrimaryButton title="授予相機權限" onPress={requestPermission} />
      </ThemedView>
    );
  }

  const handle = (r: BarcodeScanningResult) => {
    if (handled.current) return;
    handled.current = true;
    onScanned(r.data, r.type);
  };

  return (
    <View style={styles.wrap}>
      <CameraView style={styles.camera} barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }} onBarcodeScanned={handle} />
      <View style={styles.hint}>
        <ThemedText type="small" themeColor="textSecondary">
          將條碼 / QR 對準畫面中央
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  centerText: {
    textAlign: 'center',
  },
  wrap: {
    flex: 1,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  hint: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
