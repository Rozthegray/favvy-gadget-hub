import 'dotenv/config';
import { PrismaClient, Condition } from '@prisma/client';
import {
  searchPhoneCatalog,
  hydrateMasterDevice,
  OfficialColor,
} from '../src/lib/phone-catalog';

const prisma = new PrismaClient();

interface SeedTarget {
  query: string;
  category:
    | 'Phones'
    | 'Laptops & MacBooks'
    | 'iPads & Tablets'
    | 'Gaming (PS5)'
    | 'Smart Glasses'
    | 'Headsets & Audio'
    | 'Apple Watches'
    | 'Speakers'
    | 'Accessories';
  storage: string;
  condition: Condition;
  priceNgn: number;
  stock: number;
}

const FULL_2022_2026_LINEUP: SeedTarget[] = [
  // ======================== 1. APPLE IPHONES ========================
  { query: 'iPhone Duo', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 3100000, stock: 1 },
  { query: 'iPhone 18 Pro Max', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 2450000, stock: 2 },
  { query: 'iPhone 18 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 2150000, stock: 2 },
  { query: 'iPhone 17 Pro Max', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1950000, stock: 3 },
  { query: 'iPhone 17 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1780000, stock: 3 },
  { query: 'iPhone Air', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1480000, stock: 3 },
  { query: 'iPhone 17', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1360000, stock: 4 },
  { query: 'iPhone 17e', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 980000, stock: 4 },
  { query: 'iPhone 16 Pro Max', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1580000, stock: 3 },
  { query: 'iPhone 16 Pro', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1380000, stock: 3 },
  { query: 'iPhone 16 Plus', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1080000, stock: 2 },
  { query: 'iPhone 16', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 960000, stock: 3 },
  { query: 'iPhone 16e', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 820000, stock: 3 },
  { query: 'iPhone 15 Pro Max', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1280000, stock: 4 },
  { query: 'iPhone 15 Pro', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1100000, stock: 3 },
  { query: 'iPhone 15 Plus', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 860000, stock: 2 },
  { query: 'iPhone 15', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 780000, stock: 3 },
  { query: 'iPhone 14 Pro Max', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 950000, stock: 3 },
  { query: 'iPhone 14 Pro', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 840000, stock: 3 },
  { query: 'iPhone 14 Plus', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 620000, stock: 2 },
  { query: 'iPhone 14', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 560000, stock: 4 },
  { query: 'iPhone SE 3rd Gen', category: 'Phones', storage: '64GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 295000, stock: 3 },

  // ======================== 2. SAMSUNG GALAXY (S, NOTE, A, M, Z) ========================
  { query: 'Samsung Galaxy S26 Ultra', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 2150000, stock: 2 },
  { query: 'Samsung Galaxy S26 Plus', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1680000, stock: 2 },
  { query: 'Samsung Galaxy S26', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1420000, stock: 3 },
  { query: 'Samsung Galaxy S25 Ultra', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1750000, stock: 3 },
  { query: 'Samsung Galaxy S25 Edge', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1480000, stock: 2 },
  { query: 'Samsung Galaxy S25 Plus', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1220000, stock: 2 },
  { query: 'Samsung Galaxy S25', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1020000, stock: 3 },
  { query: 'Samsung Galaxy S24 Ultra', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1250000, stock: 4 },
  { query: 'Samsung Galaxy S24 Plus', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 890000, stock: 2 },
  { query: 'Samsung Galaxy S24', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 740000, stock: 3 },
  { query: 'Samsung Galaxy S23 Ultra', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 920000, stock: 3 },
  { query: 'Samsung Galaxy S23 Plus', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 660000, stock: 2 },
  { query: 'Samsung Galaxy S23', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 540000, stock: 3 },
  { query: 'Samsung Galaxy S22 Ultra', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 680000, stock: 3 },
  { query: 'Samsung Galaxy S22 Plus', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 450000, stock: 2 },
  { query: 'Samsung Galaxy S22', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 390000, stock: 3 },
  { query: 'Samsung Galaxy Note 20 Ultra', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 520000, stock: 2 },
  { query: 'Samsung Galaxy Z Fold 7', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 2450000, stock: 1 },
  { query: 'Samsung Galaxy Z Flip 7', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1480000, stock: 2 },
  { query: 'Samsung Galaxy A56', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 620000, stock: 4 },
  { query: 'Samsung Galaxy A55', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 495000, stock: 5 },
  { query: 'Samsung Galaxy A36', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 440000, stock: 4 },
  { query: 'Samsung Galaxy A35', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 385000, stock: 5 },
  { query: 'Samsung Galaxy A26', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 340000, stock: 5 },
  { query: 'Samsung Galaxy A16', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 245000, stock: 6 },
  { query: 'Samsung Galaxy A54', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 345000, stock: 3 },
  { query: 'Samsung Galaxy M55', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 465000, stock: 3 },
  { query: 'Samsung Galaxy M35', category: 'Phones', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 335000, stock: 4 },
  { query: 'Samsung Galaxy M54', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 310000, stock: 3 },

  // ======================== 3. INFINIX, TECNO, REALME GT, XIAOMI, PIXEL, ONEPLUS ========================
  { query: 'Infinix GT 30 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 540000, stock: 3 },
  { query: 'Infinix GT 20 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 465000, stock: 4 },
  { query: 'Infinix Note 50 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 430000, stock: 4 },
  { query: 'Infinix Note 40 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 380000, stock: 5 },
  { query: 'Infinix Zero 40 5G', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 520000, stock: 3 },
  { query: 'Tecno Phantom V Fold 2', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 1620000, stock: 2 },
  { query: 'Tecno Camon 40 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 485000, stock: 4 },
  { query: 'Tecno Camon 30 Premier', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 650000, stock: 3 },
  { query: 'Tecno Spark 30 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 255000, stock: 6 },
  { query: 'Realme GT 7 Pro', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1120000, stock: 2 },
  { query: 'Realme GT 6', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 780000, stock: 3 },
  { query: 'Realme GT 2 Pro', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 460000, stock: 2 },
  { query: 'Xiaomi 15 Ultra', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 1780000, stock: 2 },
  { query: 'Xiaomi 14 Ultra', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 1380000, stock: 2 },
  { query: 'Xiaomi 13 Lite', category: 'Phones', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 410000, stock: 3 },
  { query: 'Redmi Note 14 Pro Plus', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 560000, stock: 4 },
  { query: 'POCO F6 Pro', category: 'Phones', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 790000, stock: 3 },
  { query: 'Google Pixel 10 Pro XL', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1680000, stock: 2 },
  { query: 'Google Pixel 9 Pro', category: 'Phones', storage: '256GB', condition: Condition.OPEN_BOX, priceNgn: 1240000, stock: 2 },
  { query: 'Google Pixel 8 Pro', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 780000, stock: 3 },
  { query: 'Google Pixel 7 Pro', category: 'Phones', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 520000, stock: 3 },
  { query: 'OnePlus 13', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1320000, stock: 2 },
  { query: 'OnePlus 12', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 980000, stock: 3 },
  { query: 'OnePlus Nord 4', category: 'Phones', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 640000, stock: 3 },

  // ======================== 4. LAPTOPS & MACBOOKS (M1-M6 + WINDOWS) ========================
  { query: 'MacBook Pro 14 M6', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 3150000, stock: 2 },
  { query: 'MacBook Pro 14 M5', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 2750000, stock: 2 },
  { query: 'MacBook Pro 14 M4 Pro', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.OPEN_BOX, priceNgn: 2450000, stock: 2 },
  { query: 'MacBook Pro 14 M3 Pro', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 2150000, stock: 2 },
  { query: 'MacBook Pro 14 M2 Pro', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1750000, stock: 2 },
  { query: 'MacBook Pro 14 M1 Pro', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1380000, stock: 3 },
  { query: 'MacBook Air M5 13', category: 'Laptops & MacBooks', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1950000, stock: 3 },
  { query: 'MacBook Air M4 13', category: 'Laptops & MacBooks', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1680000, stock: 3 },
  { query: 'MacBook Air M3 13', category: 'Laptops & MacBooks', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1380000, stock: 3 },
  { query: 'MacBook Air M2 13', category: 'Laptops & MacBooks', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 1120000, stock: 4 },
  { query: 'MacBook Air M1 13', category: 'Laptops & MacBooks', storage: '256GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 820000, stock: 5 },
  { query: 'HP EliteBook 840 G10', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 880000, stock: 4 },
  { query: 'HP Spectre x360 14', category: 'Laptops & MacBooks', storage: '1TB', condition: Condition.OPEN_BOX, priceNgn: 1650000, stock: 2 },
  { query: 'Dell XPS 13 9340', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.OPEN_BOX, priceNgn: 1720000, stock: 2 },
  { query: 'Dell Latitude 7440', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 920000, stock: 3 },
  { query: 'Lenovo ThinkPad X1 Carbon Gen 12', category: 'Laptops & MacBooks', storage: '512GB', condition: Condition.OPEN_BOX, priceNgn: 1850000, stock: 2 },
  { query: 'ASUS ROG Zephyrus G14', category: 'Laptops & MacBooks', storage: '1TB', condition: Condition.BRAND_NEW, priceNgn: 2350000, stock: 2 },

  // ======================== 5. IPADS & TABLETS ========================
  { query: 'iPad Pro 11 M5', category: 'iPads & Tablets', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1850000, stock: 2 },
  { query: 'iPad Pro 11 M4', category: 'iPads & Tablets', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1520000, stock: 3 },
  { query: 'iPad Air M3 11', category: 'iPads & Tablets', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 1080000, stock: 3 },
  { query: 'iPad Air M2 11', category: 'iPads & Tablets', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 880000, stock: 3 },
  { query: 'iPad 11th Gen A16', category: 'iPads & Tablets', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 640000, stock: 4 },
  { query: 'iPad 10th Gen', category: 'iPads & Tablets', storage: '64GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 460000, stock: 4 },
  { query: 'iPad Mini 7th Gen', category: 'iPads & Tablets', storage: '128GB', condition: Condition.BRAND_NEW, priceNgn: 860000, stock: 3 },
  { query: 'Samsung Galaxy Tab S10 Ultra', category: 'iPads & Tablets', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 1680000, stock: 2 },
  { query: 'Samsung Galaxy Tab S9', category: 'iPads & Tablets', storage: '128GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 820000, stock: 3 },

  // ======================== 6. SMARTWATCHES ========================
  { query: 'Apple Watch Ultra 3', category: 'Apple Watches', storage: '64GB', condition: Condition.BRAND_NEW, priceNgn: 1320000, stock: 2 },
  { query: 'Apple Watch Ultra 2', category: 'Apple Watches', storage: '64GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 890000, stock: 3 },
  { query: 'Apple Watch Series 11', category: 'Apple Watches', storage: '64GB', condition: Condition.BRAND_NEW, priceNgn: 720000, stock: 3 },
  { query: 'Apple Watch Series 10', category: 'Apple Watches', storage: '64GB', condition: Condition.BRAND_NEW, priceNgn: 620000, stock: 4 },
  { query: 'Apple Watch Series 9', category: 'Apple Watches', storage: '64GB', condition: Condition.UK_USED_GRADE_A, priceNgn: 430000, stock: 4 },
  { query: 'Apple Watch SE 2', category: 'Apple Watches', storage: 'Standard', condition: Condition.UK_USED_GRADE_A, priceNgn: 280000, stock: 4 },
  { query: 'Samsung Galaxy Watch Ultra', category: 'Apple Watches', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 780000, stock: 2 },
  { query: 'Samsung Galaxy Watch 7', category: 'Apple Watches', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 410000, stock: 3 },

  // ======================== 7. AIRPODS & HEADSETS ========================
  { query: 'AirPods Pro 3', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 420000, stock: 4 },
  { query: 'AirPods Pro 2 USB-C', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 335000, stock: 6 },
  { query: 'AirPods 4 ANC', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 285000, stock: 5 },
  { query: 'AirPods Max USB-C', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 860000, stock: 3 },
  { query: 'Samsung Galaxy Buds 3 Pro', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 310000, stock: 4 },
  { query: 'Sony WH-1000XM6', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 640000, stock: 3 },
  { query: 'Sony WH-1000XM5', category: 'Headsets & Audio', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 485000, stock: 4 },

  // ======================== 8. SPEAKERS ========================
  { query: 'JBL PartyBox 320', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 920000, stock: 2 },
  { query: 'JBL PartyBox Encore Essential', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 415000, stock: 3 },
  { query: 'JBL Boombox 3', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 690000, stock: 2 },
  { query: 'JBL Xtreme 4', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 495000, stock: 3 },
  { query: 'JBL Charge 5', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 245000, stock: 5 },
  { query: 'JBL Flip 6', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 175000, stock: 6 },
  { query: 'Harman Kardon Onyx Studio 9', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 395000, stock: 3 },
  { query: 'Sony ULT Field 7', category: 'Speakers', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 620000, stock: 2 },

  // ======================== 9. GAMING CONSOLES ========================
  { query: 'Sony PlayStation 5 Pro', category: 'Gaming (PS5)', storage: '2TB', condition: Condition.BRAND_NEW, priceNgn: 1320000, stock: 2 },
  { query: 'Sony PlayStation 5 Slim Disc', category: 'Gaming (PS5)', storage: '1TB', condition: Condition.BRAND_NEW, priceNgn: 865000, stock: 4 },
  { query: 'Sony PlayStation Portal', category: 'Gaming (PS5)', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 365000, stock: 3 },
  { query: 'Nintendo Switch 2', category: 'Gaming (PS5)', storage: '256GB', condition: Condition.BRAND_NEW, priceNgn: 780000, stock: 3 },
  { query: 'Nintendo Switch OLED', category: 'Gaming (PS5)', storage: '64GB', condition: Condition.BRAND_NEW, priceNgn: 485000, stock: 4 },
  { query: 'Xbox Series X', category: 'Gaming (PS5)', storage: '1TB', condition: Condition.BRAND_NEW, priceNgn: 890000, stock: 2 },
  { query: 'Xbox Series S', category: 'Gaming (PS5)', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 495000, stock: 3 },
  { query: 'Steam Deck OLED', category: 'Gaming (PS5)', storage: '512GB', condition: Condition.BRAND_NEW, priceNgn: 980000, stock: 2 },

  // ======================== 10. SMART GLASSES ========================
  { query: 'Ray-Ban Meta Smart Glasses Wayfarer', category: 'Smart Glasses', storage: 'Standard', condition: Condition.BRAND_NEW, priceNgn: 560000, stock: 3 },
];

async function main() {
  const categoryArg = process.argv
    .find((arg) => arg.startsWith('--category='))
    ?.split('=')[1]
    ?.trim();

  const targets = categoryArg
    ? FULL_2022_2026_LINEUP.filter(
        (t) => t.category.toLowerCase() === categoryArg.toLowerCase()
      )
    : FULL_2022_2026_LINEUP;

  if (targets.length === 0) {
    console.error(`❌ No items matched category "${categoryArg}".`);
    process.exit(1);
  }

  console.log(
    `🚀 Populating ${targets.length} device(s)${categoryArg ? ` in [${categoryArg}]` : ' across ALL categories'}...\n`
  );

  for (const item of targets) {
    try {
      const matches = await searchPhoneCatalog(item.query);
      if (!matches.length) {
        console.warn(`⚠️ Skipped (no match): ${item.query}`);
        continue;
      }

      const master = await hydrateMasterDevice(matches[0]);

      if (master.category !== item.category) {
        await prisma.masterDevice.update({
          where: { id: master.id },
          data: { category: item.category },
        });
      }

      const colors =
        (master.officialColors as unknown as OfficialColor[]) || [];
      const variantsToSeed = colors.slice(0, 3);

      for (let i = 0; i < variantsToSeed.length; i++) {
        const color = variantsToSeed[i];
        const slug =
          `${master.slug}-${item.storage}-${color.name}-${item.condition}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        await prisma.product.upsert({
          where: { slug },
          update: {
            category: item.category,
            priceKobo: item.priceNgn * 100,
            stockCount: item.stock,
            images: [color.imageUrl],
            specs: master.specsJson as object,
          },
          create: {
            masterDeviceId: master.id,
            slug,
            name: `${master.modelName} ${item.storage === 'Standard' ? '' : item.storage + ' '}(${color.name})`.trim(),
            brand: master.brand,
            category: item.category,
            condition: item.condition,
            description: `${master.modelName} (${item.storage}, ${color.name}). Verified specs, quality-tested, and ready for Lagos & nationwide dispatch.`,
            priceKobo: item.priceNgn * 100,
            stockCount: item.stock,
            storage: item.storage,
            color: color.name,
            batteryHealth:
              item.category === 'Phones' || item.category === 'iPads & Tablets'
                ? item.condition === Condition.BRAND_NEW
                  ? 100
                  : 95
                : null,
            faceIdTrueTone:
              item.category === 'Phones' || item.category === 'iPads & Tablets',
            specs: master.specsJson as object,
            images: [color.imageUrl],
            isFeatured: i === 0,
            isActive: true,
          },
        });
      }

      console.log(
        `✅ [${item.category}] ${master.modelName} — ${variantsToSeed.length} color(s) @ ₦${item.priceNgn.toLocaleString()}`
      );
      await new Promise((r) => setTimeout(r, 450));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed ${item.query}:`, msg);
    }
  }

  console.log('\n✨ Catalog population complete!');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
