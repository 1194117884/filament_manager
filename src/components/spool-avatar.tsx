import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle } from 'react-native-svg';

import { ColorSwatch } from '@/components/ui';
import { percentRemaining } from '@/lib/utils';

/** 環形進度條 + 頭像的複合元件 */
export function SpoolAvatar({
  photoUri,
  colorHex,
  remainingG,
  netWeightG,
  size = 44,
}: {
  photoUri: string | null;
  colorHex: string | null;
  remainingG: number;
  netWeightG: number;
  size?: number;
}) {
  const percent = percentRemaining(remainingG, netWeightG);
  const strokeWidth = size >= 44 ? 3 : 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percent / 100);
  // 環的顏色 = 耗材顏色（無顏色時用預設灰）
  const ringColor = colorHex || '#BDBDBD';
  const avatarSize = size - strokeWidth * 2 - 4; // 頭像比環內縮一點

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {/* 環形進度背景 */}
      <Svg width={size} height={size} style={styles.svg}>
        {/* 底色軌道 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(128,128,128,0.15)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* 進度弧 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {/* 頭像 / 色塊 */}
      <View style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={[styles.photo, { borderRadius: avatarSize / 2 }]} contentFit="cover" />
        ) : (
          <ColorSwatch hex={colorHex} size={avatarSize} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  avatar: {
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});