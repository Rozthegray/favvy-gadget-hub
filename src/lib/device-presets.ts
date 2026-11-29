export interface ColorPreset {
  name: string;
  hex: string;
}

export const DEVICE_COLOR_PRESETS: Record<string, ColorPreset[]> = {
  'iPhone 16 Pro': [
    { name: 'Desert Titanium', hex: '#C5A880' },
    { name: 'Natural Titanium', hex: '#A6A29A' },
    { name: 'White Titanium', hex: '#F2F1ED' },
    { name: 'Black Titanium', hex: '#262628' },
  ],
  'iPhone 15 Pro Max': [
    { name: 'Natural Titanium', hex: '#A6A29A' },
    { name: 'Blue Titanium', hex: '#2F3A48' },
    { name: 'White Titanium', hex: '#F2F1ED' },
    { name: 'Black Titanium', hex: '#262628' },
  ],
  'Samsung Galaxy S24 Ultra': [
    { name: 'Titanium Gray', hex: '#8E8C84' },
    { name: 'Titanium Black', hex: '#2C2C2E' },
    { name: 'Titanium Violet', hex: '#4B4559' },
    { name: 'Titanium Yellow', hex: '#E8D89B' },
  ],
  'MacBook Pro 14" M3': [
    { name: 'Space Black', hex: '#252629' },
    { name: 'Silver', hex: '#E3E4E5' },
  ],
  'PS5 Slim': [
    { name: 'White / Black', hex: '#F4F4F6' },
    { name: 'Midnight Black', hex: '#141416' },
    { name: 'Cobalt Blue', hex: '#1C3E7A' },
  ],
};
