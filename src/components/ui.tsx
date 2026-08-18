import { type ReactNode, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type DimensionValue,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// ---------------------------------------------------------------------------
// ColorSwatch
// ---------------------------------------------------------------------------

export function ColorSwatch({
  hex,
  size = 20,
  selected = false,
}: {
  hex: string | null;
  size?: number;
  selected?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.swatch,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: hex ?? '#CCCCCC',
          borderColor: selected ? ACCENT : theme.backgroundSelected,
        },
        selected && styles.swatchSelected,
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// ProgressBar
// ---------------------------------------------------------------------------

export function ProgressBar({
  percent,
  color = ACCENT,
  height = 8,
}: {
  percent: number;
  color?: string;
  height?: number;
}) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { height, backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.fill, { width: (clamped + '%') as DimensionValue, backgroundColor: color }]} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Chip / ChipRow
// ---------------------------------------------------------------------------

export function Chip({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? ACCENT : theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}>
      <ThemedText type="small" style={{ color: selected ? '#FFFFFF' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function ChipRow<T>({
  options,
  selected,
  onSelect,
  labelFor,
}: {
  options: T[];
  selected: T | null;
  onSelect: (value: T) => void;
  labelFor: (value: T) => string;
}) {
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => (
        <Chip key={String(opt)} label={labelFor(opt)} selected={opt === selected} onPress={() => onSelect(opt)} />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <ThemedText type="smallBold" themeColor="textSecondary" style={[styles.label, style]}>
      {children}
    </ThemedText>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  multiline = false,
  autoFocus = false,
}: {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  suffix?: string;
  multiline?: boolean;
  autoFocus?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      {label ? <Label>{label}</Label> : null}
      <View style={[styles.inputRow, { backgroundColor: theme.backgroundElement }]}>
        <TextInput
          style={[styles.input, { color: theme.text }, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          keyboardType={keyboardType}
          multiline={multiline}
          autoFocus={autoFocus}
          selectionColor={ACCENT}
        />
        {suffix ? (
          <ThemedText type="small" themeColor="textSecondary">
            {suffix}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  placeholder,
}: {
  label?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  suffix?: string;
  placeholder?: string;
}) {
  // 保留用戶輸入的原始字串，避免輸入 "1." 時小數點被吃掉
  const [text, setText] = useState(value == null ? '' : String(value));

  // 外部 value 變更時同步（例如切換 ChipRow 預設值）
  useEffect(() => {
    const externalText = value == null ? '' : String(value);
    const externalNum = parseFloat(externalText);
    const internalNum = parseFloat(text || '0');
    if (externalNum !== internalNum) {
      setText(externalText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <TextField
      label={label}
      value={text}
      onChangeText={(t) => {
        // 允許空字串與合法的小數輸入（包含 "1." ".5" 等中間狀態）
        const cleaned = t.replace(',', '.');
        // 只允許數字、小數點、負號
        if (!/^-?\d*\.?\d*$/.test(cleaned)) return;
        setText(cleaned);
        const n = parseFloat(cleaned);
        onChange(Number.isNaN(n) ? null : n);
      }}
      keyboardType="decimal-pad"
      suffix={suffix}
      placeholder={placeholder}
    />
  );
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'danger' | 'ghost';
}) {
  const theme = useTheme();
  const bg =
    variant === 'danger' ? '#E53935' : variant === 'ghost' ? 'transparent' : ACCENT;
  const fg = variant === 'ghost' ? ACCENT : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        variant === 'ghost' && { borderWidth: 1, borderColor: ACCENT },
      ]}>
      <ThemedText type="smallBold" style={{ color: fg }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View
      style={[
        { backgroundColor: theme.backgroundElement, borderRadius: Spacing.three, padding: Spacing.three },
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
      {children}
    </ThemedText>
  );
}

export function EmptyState({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <ThemedText type="subtitle" themeColor="textSecondary">
        {title}
      </ThemedText>
      {subtitle ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.emptySub}>
          {subtitle}
        </ThemedText>
      ) : null}
      {action}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sheet (bottom modal)
// ---------------------------------------------------------------------------

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <View style={styles.sheetHeader}>
            <ThemedText type="subtitle">{title}</ThemedText>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  swatch: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  swatchSelected: {
    borderWidth: 2,
  },
  track: {
    borderRadius: 999,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  label: {
    marginBottom: Spacing.one,
  },
  field: {
    marginBottom: Spacing.three,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.two + Spacing.one,
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  sectionTitle: {
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
  },
  emptySub: {
    textAlign: 'center',
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    padding: Spacing.four,
    paddingBottom: Spacing.five,
  },
  sheetHeader: {
    marginBottom: Spacing.three,
  },
});
