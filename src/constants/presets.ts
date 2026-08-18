// 材質 / 顏色 / 線徑 / 淨重 / 幣別 的預設選項

export const MATERIALS: string[] = [
  'PLA',
  'PLA+',
  'Silk PLA',
  'Matte PLA',
  'PETG',
  'ABS',
  'ASA',
  'TPU',
  'TPE',
  'PC',
  'PA (Nylon)',
  'PET',
  'PVA',
  'HIPS',
  'Wood',
  'Carbon Fiber',
  'Glow',
];

export interface ColorPreset {
  name: string;
  hex: string;
}

export const COLORS: ColorPreset[] = [
  { name: '白色', hex: '#F5F5F5' },
  { name: '黑色', hex: '#1A1A1A' },
  { name: '淺灰', hex: '#BDBDBD' },
  { name: '深灰', hex: '#616161' },
  { name: '紅色', hex: '#E53935' },
  { name: '橙色', hex: '#FB8C00' },
  { name: '黃色', hex: '#FDD835' },
  { name: '綠色', hex: '#43A047' },
  { name: '青色', hex: '#00BCD4' },
  { name: '藍色', hex: '#1E88E5' },
  { name: '深藍', hex: '#3949AB' },
  { name: '紫色', hex: '#8E24AA' },
  { name: '粉色', hex: '#EC407A' },
  { name: '棕色', hex: '#6D4C41' },
  { name: '金色', hex: '#D4AF37' },
  { name: '銀色', hex: '#C0C0C0' },
  { name: '透明', hex: '#D7EEF5' },
  { name: '皮膚色', hex: '#FFCCBC' },
  { name: '夜光綠', hex: '#AEEA00' },
];

export const DIAMETERS: number[] = [1.75, 2.85];

export const NET_WEIGHTS: number[] = [250, 500, 750, 1000, 2000, 3000, 5000];

export const CURRENCIES: string[] = ['CNY', 'USD', 'EUR', 'TWD', 'HKD', 'JPY'];
