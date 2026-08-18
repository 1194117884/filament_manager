import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View, type AlertButton } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

import { ThemedText } from '@/components/themed-text';
import {
  ChipRow,
  ColorSwatch,
  Label,
  NumberField,
  PrimaryButton,
  TextField,
} from '@/components/ui';
import { COLORS, CURRENCIES, DIAMETERS, MATERIALS, NET_WEIGHTS } from '@/constants/presets';
import { Spacing } from '@/constants/theme';
import { formatWeight, todayIso } from '@/lib/utils';
import type { SpoolInput } from '@/types';

function defaultSpoolName(brand: string, material: string, colorName: string): string {
  const parts = [brand, material, colorName].filter(Boolean);
  return parts.length ? parts.join(' ') : '未命名耗材';
}

function normalizeHex(hex: string): string {
  let h = hex.trim();
  if (!h) return '';
  if (!h.startsWith('#')) h = '#' + h;
  return h;
}

export function SpoolForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: SpoolInput | null;
  submitLabel: string;
  onSubmit: (input: SpoolInput) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [material, setMaterial] = useState(initial?.material ?? '');
  const [colorName, setColorName] = useState(initial?.colorName ?? '');
  const [colorHex, setColorHex] = useState(initial?.colorHex ?? '');
  const [diameter, setDiameter] = useState<number | null>(initial?.diameter ?? 1.75);
  const [netWeightG, setNetWeightG] = useState<number | null>(initial?.netWeightG ?? 1000);
  const [spoolWeightG, setSpoolWeightG] = useState<number | null>(initial?.spoolWeightG ?? null);
  const [price, setPrice] = useState<number | null>(initial?.price ?? null);
  const [currency, setCurrency] = useState(initial?.currency ?? 'CNY');
  const [purchaseDate, setPurchaseDate] = useState(initial?.purchaseDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [photoUri, setPhotoUri] = useState(initial?.photoUri ?? '');
  const [error, setError] = useState<string | null>(null);

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('需要相機權限', '請在系統設定中允許相機權限');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setPhotoUri(res.assets[0].uri);
  };

  const pickFromLibrary = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setPhotoUri(res.assets[0].uri);
  };

  const pickPhoto = () => {
    const buttons: AlertButton[] = [
      { text: '拍照', onPress: () => { void takePhoto(); } },
      { text: '從相簿選擇', onPress: () => { void pickFromLibrary(); } },
    ];
    if (photoUri) {
      buttons.push({ text: '移除照片', style: 'destructive', onPress: () => setPhotoUri('') });
    }
    buttons.push({ text: '取消', style: 'cancel' });
    Alert.alert('耗材照片', undefined, buttons);
  };

  const submit = () => {
    const mat = material.trim();
    if (!mat) {
      setError('請填寫材質（例如 PLA）');
      return;
    }
    if (netWeightG == null || netWeightG <= 0) {
      setError('請填寫正確的淨重（克）');
      return;
    }
    onSubmit({
      name: name.trim() || defaultSpoolName(brand.trim(), mat, colorName.trim()),
      brand: brand.trim() || null,
      material: mat,
      colorName: colorName.trim() || null,
      colorHex: normalizeHex(colorHex) || null,
      diameter: diameter ?? 1.75,
      netWeightG,
      spoolWeightG,
      price,
      currency,
      purchaseDate: purchaseDate.trim() || null,
      notes: notes.trim() || null,
      photoUri: photoUri || null,
    });
  };

  const pickColor = (preset: { name: string; hex: string }) => {
    setColorName(preset.name);
    setColorHex(preset.hex);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.photoWrap}>
        <Pressable onPress={pickPhoto} style={styles.photoPress}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="camera" size={30} color="#9E9E9E" />
              <ThemedText type="small" themeColor="textSecondary">
                拍照
              </ThemedText>
            </View>
          )}
        </Pressable>
      </View>

      <TextField label="名稱（留空自動產生）" value={name} onChangeText={setName} placeholder="拓竹 PLA 白色" />
      <TextField label="品牌" value={brand} onChangeText={setBrand} placeholder="Bambu Lab / Sunlu / ..." />

      <Label>材質</Label>
      <TextField value={material} onChangeText={setMaterial} placeholder="PLA / PETG / ABS / TPU ..." />
      <View style={styles.gap} />
      <ChipRow options={MATERIALS} selected={material} onSelect={setMaterial} labelFor={(v) => v} />

      <Label style={styles.block}>顏色</Label>
      <View style={styles.swatchGrid}>
        {COLORS.map((c) => {
          const active = colorHex === c.hex;
          return (
            <Pressable key={c.hex} onPress={() => pickColor(c)} style={styles.swatchItem}>
              <ColorSwatch hex={c.hex} size={32} selected={active} />
              <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'} numberOfLines={1}>
                {c.name}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.colorRow}>
        <ColorSwatch hex={normalizeHex(colorHex) || null} size={22} />
        <ThemedText type="small" themeColor="textSecondary">
          目前：{colorName || '未選'} {normalizeHex(colorHex) ? '· ' + normalizeHex(colorHex) : ''}
        </ThemedText>
      </View>
      <TextField label="自訂顏色代碼" value={colorHex} onChangeText={setColorHex} placeholder="#RRGGBB" />

      <Label style={styles.block}>線徑</Label>
      <ChipRow options={DIAMETERS} selected={diameter} onSelect={setDiameter} labelFor={(v) => v + ' mm'} />

      <Label style={styles.block}>淨重（耗材本身的重量）</Label>
      <ChipRow options={NET_WEIGHTS} selected={netWeightG} onSelect={setNetWeightG} labelFor={(v) => formatWeight(v)} />
      <View style={styles.gap} />
      <NumberField label="自訂淨重" value={netWeightG} onChange={setNetWeightG} suffix="g" />

      <NumberField label="空線盤重量（選填，上秤校準用）" value={spoolWeightG} onChange={setSpoolWeightG} suffix="g" />

      <Label style={styles.block}>價格</Label>
      <NumberField value={price} onChange={setPrice} suffix={currency} />
      <View style={styles.gap} />
      <ChipRow options={CURRENCIES} selected={currency} onSelect={setCurrency} labelFor={(v) => v} />

      <TextField label="購入日期（選填）" value={purchaseDate} onChangeText={setPurchaseDate} placeholder="YYYY-MM-DD" />
      <Pressable onPress={() => setPurchaseDate(todayIso())} style={styles.todayBtn}>
        <ThemedText type="small" style={styles.todayText}>
          填入今天
        </ThemedText>
      </Pressable>

      <TextField label="備註（選填）" value={notes} onChangeText={setNotes} multiline />

      {error ? (
        <ThemedText type="small" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      <PrimaryButton title={submitLabel} onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  photoWrap: {
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  photoPress: {
    borderRadius: 999,
  },
  photo: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  photoPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CCCCCC',
  },
  gap: {
    height: Spacing.two,
  },
  block: {
    marginTop: Spacing.two,
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  swatchItem: {
    width: 60,
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  todayBtn: {
    marginTop: -Spacing.two,
    marginBottom: Spacing.three,
  },
  todayText: {
    color: '#208AEF',
  },
  error: {
    color: '#E53935',
    marginBottom: Spacing.two,
  },
});
