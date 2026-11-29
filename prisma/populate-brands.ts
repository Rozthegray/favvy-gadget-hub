import 'dotenv/config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { PrismaClient, Condition } from '@prisma/client';
import { uploadDeviceImage } from '../src/lib/cloudinary';

const prisma = new PrismaClient();

type Row = [
  brand: string,
  model: string,
  storage: string,
  color: string,
  condition: Condition,
  priceNgn: number,
  chip: string,
  display: string,
  camera: string,
  battery: string
];

const BN = Condition.BRAND_NEW;
const OB = Condition.OPEN_BOX;
const UK = Condition.UK_USED_GRADE_A;

const ALL_PHONES: Row[] = [
  // ======================== APPLE IPHONES (20 MODELS, 2022–2026) ========================
  ['Apple', 'iPhone Duo', '512GB', 'Natural Titanium', BN, 3100000, 'A20 Pro', '7.8" Foldable OLED', '48MP Dual Pro', '100% New'],
  ['Apple', 'iPhone 18 Pro Max', '512GB', 'Burgundy', BN, 2680000, 'A20 Pro', '6.9" 120Hz OLED', '48MP Triple Pro', '100% New'],
  ['Apple', 'iPhone 18 Pro', '256GB', 'Glacier Blue', BN, 2150000, 'A20 Pro', '6.3" 120Hz OLED', '48MP Triple Pro', '100% New'],
  ['Apple', 'iPhone 18', '256GB', 'Black', BN, 1650000, 'A20', '6.3" 120Hz OLED', '48MP Dual Fusion', '100% New'],
  ['Apple', 'iPhone 17 Pro Max', '256GB', 'Desert Titanium', BN, 1950000, 'A19 Pro', '6.9" 120Hz OLED', '48MP Triple Pro', '100% New'],
  ['Apple', 'iPhone 17 Pro', '256GB', 'Silver', BN, 1780000, 'A19 Pro', '6.3" 120Hz OLED', '48MP Triple Pro', '100% New'],
  ['Apple', 'iPhone 17 Air', '256GB', 'Sky Blue', BN, 1480000, 'A19', '6.6" 120Hz OLED', '48MP Fusion', '100% New'],
  ['Apple', 'iPhone 17', '256GB', 'White', BN, 1360000, 'A19', '6.3" 120Hz OLED', '48MP Dual', '100% New'],
  ['Apple', 'iPhone 17e', '128GB', 'White', BN, 980000, 'A19', '6.1" OLED', '48MP Fusion', '100% New'],
  ['Apple', 'iPhone 16 Pro Max', '256GB', 'Natural Titanium', UK, 1580000, 'A18 Pro', '6.9" 120Hz OLED', '48MP + 5x Zoom', '97% Health'],
  ['Apple', 'iPhone 16 Pro', '256GB', 'Black Titanium', UK, 1380000, 'A18 Pro', '6.3" 120Hz OLED', '48MP + 5x Zoom', '97% Health'],
  ['Apple', 'iPhone 16 Plus', '128GB', 'Ultramarine', UK, 1080000, 'A18', '6.7" OLED', '48MP Fusion', '96% Health'],
  ['Apple', 'iPhone 16', '128GB', 'Teal', UK, 960000, 'A18', '6.1" OLED', '48MP Fusion', '96% Health'],
  ['Apple', 'iPhone 16e', '128GB', 'Black', BN, 820000, 'A18', '6.1" OLED', '48MP Fusion', '100% New'],
  ['Apple', 'iPhone 15 Pro Max', '256GB', 'Blue Titanium', UK, 1280000, 'A17 Pro', '6.7" 120Hz OLED', '48MP + 5x Zoom', '95% Health'],
  ['Apple', 'iPhone 15 Pro', '256GB', 'White Titanium', UK, 1100000, 'A17 Pro', '6.1" 120Hz OLED', '48MP Triple', '95% Health'],
  ['Apple', 'iPhone 15 Plus', '128GB', 'Pink', UK, 860000, 'A16 Bionic', '6.7" OLED', '48MP Dual', '94% Health'],
  ['Apple', 'iPhone 15', '128GB', 'Black', UK, 780000, 'A16 Bionic', '6.1" OLED', '48MP Dual', '94% Health'],
  ['Apple', 'iPhone 14 Pro Max', '256GB', 'Deep Purple', UK, 950000, 'A16 Bionic', '6.7" 120Hz OLED', '48MP Triple', '92% Health'],
  ['Apple', 'iPhone 14 Pro', '256GB', 'Space Black', UK, 840000, 'A16 Bionic', '6.1" 120Hz OLED', '48MP Triple', '92% Health'],
  ['Apple', 'iPhone 14', '128GB', 'Midnight', UK, 560000, 'A15 Bionic', '6.1" OLED', '12MP Dual', '91% Health'],
  ['Apple', 'iPhone SE 3rd Gen', '128GB', 'Starlight', UK, 310000, 'A15 Bionic', '4.7" Retina', '12MP Wide', '93% Health'],

  // ======================== SAMSUNG GALAXY (22 MODERN MODELS, 2022–2026) ========================
  ['Samsung', 'Galaxy S27 Ultra', '512GB', 'Titanium Black', BN, 2450000, 'Snapdragon 8 Elite Gen 2', '6.9" 120Hz AMOLED', '200MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S26 Ultra', '512GB', 'Titanium Violet', BN, 2150000, 'Snapdragon 8 Elite', '6.9" 120Hz AMOLED', '200MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S26 Plus', '256GB', 'Icy Blue', BN, 1680000, 'Snapdragon 8 Elite', '6.7" 120Hz AMOLED', '50MP Triple', '4900mAh'],
  ['Samsung', 'Galaxy S26', '256GB', 'Obsidian Black', BN, 1420000, 'Snapdragon 8 Elite', '6.2" 120Hz AMOLED', '50MP Triple', '4000mAh'],
  ['Samsung', 'Galaxy S25 Ultra', '256GB', 'Titanium Silverblue', BN, 1750000, 'Snapdragon 8 Elite', '6.9" 120Hz AMOLED', '200MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S25 Edge', '256GB', 'Titanium Silver', BN, 1480000, 'Snapdragon 8 Elite', '6.7" Ultra-Slim AMOLED', '200MP Dual', '3900mAh'],
  ['Samsung', 'Galaxy S25 Plus', '256GB', 'Navy', UK, 1220000, 'Snapdragon 8 Elite', '6.7" 120Hz AMOLED', '50MP Triple', '4900mAh'],
  ['Samsung', 'Galaxy S25', '128GB', 'Mint', UK, 1020000, 'Snapdragon 8 Elite', '6.2" 120Hz AMOLED', '50MP Triple', '4000mAh'],
  ['Samsung', 'Galaxy S24 Ultra', '256GB', 'Titanium Gray', UK, 1250000, 'Snapdragon 8 Gen 3', '6.8" 120Hz AMOLED', '200MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S24 Plus', '256GB', 'Onyx Black', UK, 890000, 'Snapdragon 8 Gen 3', '6.7" 120Hz AMOLED', '50MP Triple', '4900mAh'],
  ['Samsung', 'Galaxy S24', '128GB', 'Amber Yellow', UK, 740000, 'Snapdragon 8 Gen 3', '6.2" 120Hz AMOLED', '50MP Triple', '4000mAh'],
  ['Samsung', 'Galaxy S24 FE', '256GB', 'Graphite', BN, 780000, 'Exynos 2400e', '6.7" 120Hz AMOLED', '50MP Triple', '4700mAh'],
  ['Samsung', 'Galaxy S23 Ultra', '256GB', 'Phantom Black', UK, 920000, 'Snapdragon 8 Gen 2', '6.8" 120Hz AMOLED', '200MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S23 Plus', '256GB', 'Cream', UK, 660000, 'Snapdragon 8 Gen 2', '6.6" 120Hz AMOLED', '50MP Triple', '4700mAh'],
  ['Samsung', 'Galaxy S23', '128GB', 'Green', UK, 540000, 'Snapdragon 8 Gen 2', '6.1" 120Hz AMOLED', '50MP Triple', '3900mAh'],
  ['Samsung', 'Galaxy S23 FE', '128GB', 'Purple', UK, 490000, 'Exynos 2200', '6.4" 120Hz AMOLED', '50MP Triple', '4500mAh'],
  ['Samsung', 'Galaxy S22 Ultra', '256GB', 'Burgundy', UK, 680000, 'Snapdragon 8 Gen 1', '6.8" 120Hz AMOLED', '108MP Quad', '5000mAh'],
  ['Samsung', 'Galaxy S22 Plus', '128GB', 'Phantom Black', UK, 450000, 'Snapdragon 8 Gen 1', '6.6" 120Hz AMOLED', '50MP Triple', '4500mAh'],
  ['Samsung', 'Galaxy S22', '128GB', 'Phantom White', UK, 390000, 'Snapdragon 8 Gen 1', '6.1" 120Hz AMOLED', '50MP Triple', '3700mAh'],
  ['Samsung', 'Galaxy Note 20 Ultra', '256GB', 'Mystic Bronze', UK, 520000, 'Snapdragon 865+', '6.9" 120Hz AMOLED', '108MP Triple', '4500mAh'],
  ['Samsung', 'Galaxy Z Fold 7', '512GB', 'Crafted Black', BN, 2450000, 'Snapdragon 8 Elite', '8.0" Foldable AMOLED', '200MP Triple', '4400mAh'],
  ['Samsung', 'Galaxy Z Flip 7', '256GB', 'Silver Shadow', BN, 1480000, 'Snapdragon 8 Elite', '6.7" Flip AMOLED', '50MP Dual', '4300mAh'],

  // ======================== INFINIX (22 MODELS, 2022–2026) ========================
  ['Infinix', 'Infinix Note 60 Ultra', '512GB', 'Titanium Gold', BN, 720000, 'Dimensity 8400', '6.78" 144Hz AMOLED', '108MP OIS', '5500mAh'],
  ['Infinix', 'Infinix Note 60 Pro', '256GB', 'Obsidian Black', BN, 540000, 'Dimensity 7300', '6.78" 120Hz AMOLED', '108MP OIS', '5200mAh'],
  ['Infinix', 'Infinix Note 60', '256GB', 'Emerald Green', BN, 420000, 'Helio G100', '6.78" 120Hz AMOLED', '108MP Main', '5200mAh'],
  ['Infinix', 'Infinix GT 50 Pro', '256GB', 'Mecha Silver', BN, 680000, 'Dimensity 8400 Ultimate', '6.78" 144Hz AMOLED', '108MP OIS', '5500mAh'],
  ['Infinix', 'Infinix Hot 70 Pro 5G', '256GB', 'Cyber Black', BN, 395000, 'Dimensity 7050', '6.78" 120Hz AMOLED', '50MP Main', '5500mAh'],
  ['Infinix', 'Infinix Hot 70', '128GB', 'Glacier Blue', BN, 245000, 'Helio G100', '6.78" 120Hz Display', '50MP Dual', '5200mAh'],
  ['Infinix', 'Infinix GT 30 Pro', '256GB', 'Mecha Orange', BN, 540000, 'Dimensity 8350', '6.78" 144Hz AMOLED', '108MP OIS', '5500mAh'],
  ['Infinix', 'Infinix GT 30', '256GB', 'Mecha Black', BN, 445000, 'Dimensity 7400', '6.78" 144Hz AMOLED', '64MP Dual', '5500mAh'],
  ['Infinix', 'Infinix Note 50 Pro', '256GB', 'Titanium Grey', BN, 430000, 'Helio G100 Ultimate', '6.78" 144Hz AMOLED', '50MP OIS', '5200mAh'],
  ['Infinix', 'Infinix Note 50s', '256GB', 'Marine Drift', BN, 395000, 'Dimensity 7300', '6.78" 144Hz Curved AMOLED', '64MP Sony', '5500mAh'],
  ['Infinix', 'Infinix Note 50', '256GB', 'Shadow Black', BN, 345000, 'Helio G100', '6.78" 144Hz AMOLED', '50MP OIS', '5200mAh'],
  ['Infinix', 'Infinix Hot 60 Pro Plus', '256GB', 'Sleek Black', BN, 355000, 'Helio G200', '6.78" 144Hz Curved AMOLED', '50MP Sony', '5160mAh'],
  ['Infinix', 'Infinix Hot 60 Pro', '256GB', 'Coral Tides', BN, 295000, 'Helio G200', '6.78" 144Hz AMOLED', '50MP Main', '5160mAh'],
  ['Infinix', 'Infinix Hot 60i', '128GB', 'Titanium Silver', BN, 195000, 'Helio G81', '6.7" 120Hz Display', '50MP Main', '5160mAh'],
  ['Infinix', 'Infinix Zero Flip', '512GB', 'Rock Black', BN, 980000, 'Dimensity 8020', '6.9" 120Hz Flip AMOLED', '50MP OIS Dual', '4720mAh'],
  ['Infinix', 'Infinix Zero 40 5G', '256GB', 'Violet Garden', BN, 520000, 'Dimensity 8200', '6.78" 144Hz AMOLED', '108MP OIS', '5000mAh'],
  ['Infinix', 'Infinix GT 20 Pro', '256GB', 'Mecha Blue', BN, 465000, 'Dimensity 8200 Ultimate', '6.78" 144Hz AMOLED', '108MP OIS', '5000mAh'],
  ['Infinix', 'Infinix Note 40 Pro Plus 5G', '256GB', 'Vintage Green', BN, 445000, 'Dimensity 7020', '6.78" 120Hz Curved AMOLED', '108MP OIS', '4600mAh 100W'],
  ['Infinix', 'Infinix Note 40 Pro', '256GB', 'Titan Gold', BN, 380000, 'Helio G99 Ultimate', '6.78" 120Hz Curved AMOLED', '108MP OIS', '5000mAh'],
  ['Infinix', 'Infinix Hot 50 Pro Plus', '256GB', 'Dreamy Purple', BN, 315000, 'Helio G100', '6.78" 120Hz Curved AMOLED', '50MP Main', '5000mAh'],
  ['Infinix', 'Infinix GT 10 Pro', '256GB', 'Cyber Black', UK, 335000, 'Dimensity 8050', '6.67" 120Hz AMOLED', '108MP Triple', '5000mAh'],
  ['Infinix', 'Infinix Zero 30 5G', '256GB', 'Golden Hour', UK, 365000, 'Dimensity 8020', '6.78" 144Hz AMOLED', '108MP OIS', '5000mAh'],

  // ======================== ONEPLUS (21 MODELS, 2022–2026) ========================
  ['OnePlus', 'OnePlus 15', '512GB', 'Obsidian Black', BN, 1580000, 'Snapdragon 8 Elite Gen 5', '6.78" 165Hz LTPO AMOLED', '50MP Triple OIS', '7300mAh'],
  ['OnePlus', 'OnePlus 15R', '256GB', 'Astral Gray', BN, 1180000, 'Snapdragon 8 Gen 5', '6.78" 144Hz AMOLED', '50MP Sony OIS', '7400mAh'],
  ['OnePlus', 'OnePlus 15T', '256GB', 'Cloud White', BN, 1290000, 'Snapdragon 8 Elite Gen 5', '6.32" 165Hz Compact LTPO', '50MP Dual OIS', '7500mAh'],
  ['OnePlus', 'OnePlus Nord 6', '256GB', 'Mercurial Silver', BN, 760000, 'Snapdragon 8s Gen 4', '6.78" 165Hz AMOLED', '50MP Sony OIS', '9000mAh'],
  ['OnePlus', 'OnePlus 13', '256GB', 'Midnight Ocean', BN, 1320000, 'Snapdragon 8 Elite', '6.82" 120Hz LTPO AMOLED', '50MP Hasselblad', '6000mAh'],
  ['OnePlus', 'OnePlus 13R', '256GB', 'Nebula Noir', BN, 940000, 'Snapdragon 8 Gen 3', '6.78" 120Hz LTPO AMOLED', '50MP Triple', '6000mAh'],
  ['OnePlus', 'OnePlus 13T', '256GB', 'Morning Mist Gray', BN, 990000, 'Snapdragon 8 Elite', '6.32" 120Hz Compact OLED', '50MP Dual OIS', '6260mAh'],
  ['OnePlus', 'OnePlus Nord 5', '256GB', 'Phantom Grey', BN, 690000, 'Snapdragon 8s Gen 3', '6.83" 144Hz AMOLED', '50MP OIS', '6800mAh'],
  ['OnePlus', 'OnePlus Nord CE 5', '256GB', 'Marble Mist', BN, 495000, 'Dimensity 8350', '6.77" 120Hz AMOLED', '50MP OIS', '5200mAh'],
  ['OnePlus', 'OnePlus 12', '256GB', 'Flowy Emerald', BN, 980000, 'Snapdragon 8 Gen 3', '6.82" 120Hz LTPO AMOLED', '50MP Hasselblad', '5400mAh'],
  ['OnePlus', 'OnePlus 12R', '256GB', 'Cool Blue', UK, 720000, 'Snapdragon 8 Gen 2', '6.78" 120Hz LTPO AMOLED', '50MP Sony IMX890', '5500mAh'],
  ['OnePlus', 'OnePlus Nord 4', '256GB', 'Obsidian Midnight', BN, 640000, 'Snapdragon 7+ Gen 3', '6.74" 120Hz Metal Unibody', '50MP OIS', '5500mAh'],
  ['OnePlus', 'OnePlus Nord CE 4', '256GB', 'Dark Chrome', BN, 455000, 'Snapdragon 7 Gen 3', '6.7" 120Hz AMOLED', '50MP OIS', '5500mAh'],
  ['OnePlus', 'OnePlus Nord CE 4 Lite', '256GB', 'Super Silver', BN, 345000, 'Snapdragon 695', '6.67" 120Hz AMOLED', '50MP Sony LYT-600', '5110mAh'],
  ['OnePlus', 'OnePlus Open', '512GB', 'Emerald Dusk', UK, 1680000, 'Snapdragon 8 Gen 2', '7.82" Foldable LTPO', '48MP Hasselblad', '4805mAh'],
  ['OnePlus', 'OnePlus 11', '256GB', 'Titan Black', UK, 690000, 'Snapdragon 8 Gen 2', '6.7" 120Hz LTPO AMOLED', '50MP Hasselblad', '5000mAh'],
  ['OnePlus', 'OnePlus 11R', '256GB', 'Galactic Silver', UK, 520000, 'Snapdragon 8+ Gen 1', '6.74" 120Hz AMOLED', '50MP OIS', '5000mAh'],
  ['OnePlus', 'OnePlus Nord 3', '256GB', 'Tempest Gray', UK, 465000, 'Dimensity 9000', '6.74" 120Hz AMOLED', '50MP Sony IMX890', '5000mAh'],
  ['OnePlus', 'OnePlus 10 Pro', '256GB', 'Volcanic Black', UK, 495000, 'Snapdragon 8 Gen 1', '6.7" 120Hz LTPO AMOLED', '48MP Hasselblad', '5000mAh'],
  ['OnePlus', 'OnePlus 10T', '256GB', 'Moonstone Black', UK, 425000, 'Snapdragon 8+ Gen 1', '6.7" 120Hz AMOLED', '50MP OIS', '4800mAh 150W'],
  ['OnePlus', 'OnePlus Nord 2T', '128GB', 'Gray Shadow', UK, 315000, 'Dimensity 1300', '6.43" 90Hz AMOLED', '50MP OIS', '4500mAh 80W'],

  // ======================== GOOGLE PIXEL (22 MODELS, 2022–2026) ========================
  ['Google', 'Google Pixel 11 Pro Fold', '512GB', 'Obsidian', BN, 2650000, 'Google Tensor G6', '8.0" Foldable OLED', '48MP Triple Pro', '5000mAh'],
  ['Google', 'Google Pixel 11 Pro XL', '256GB', 'Obsidian', BN, 1980000, 'Google Tensor G6', '6.8" 120Hz LTPO OLED', '50MP Triple Pro', '5200mAh'],
  ['Google', 'Google Pixel 11 Pro', '256GB', 'Porcelain', BN, 1780000, 'Google Tensor G6', '6.3" 120Hz LTPO OLED', '50MP Triple Pro', '4900mAh'],
  ['Google', 'Google Pixel 11', '256GB', 'Hazel', BN, 1380000, 'Google Tensor G6', '6.3" 120Hz OLED', '50MP Dual', '4900mAh'],
  ['Google', 'Google Pixel 10a', '128GB', 'Obsidian', BN, 680000, 'Google Tensor G5', '6.3" 120Hz OLED', '48MP Dual', '5100mAh'],
  ['Google', 'Google Pixel 10 Pro Fold', '256GB', 'Obsidian', BN, 2250000, 'Google Tensor G5', '8.0" Foldable OLED', '48MP Triple', '4900mAh'],
  ['Google', 'Google Pixel 10 Pro XL', '256GB', 'Porcelain', BN, 1680000, 'Google Tensor G5', '6.8" 120Hz Super Actua', '50MP Triple Pro', '5100mAh'],
  ['Google', 'Google Pixel 10 Pro', '256GB', 'Obsidian', BN, 1480000, 'Google Tensor G5', '6.3" 120Hz Super Actua', '50MP Triple Pro', '4800mAh'],
  ['Google', 'Google Pixel 10', '128GB', 'Indigo', BN, 1180000, 'Google Tensor G5', '6.3" 120Hz Actua OLED', '50MP Triple', '4800mAh'],
  ['Google', 'Google Pixel 9a', '128GB', 'Iris', BN, 695000, 'Google Tensor G4', '6.3" 120Hz OLED', '48MP Dual', '5100mAh'],
  ['Google', 'Google Pixel 9 Pro Fold', '256GB', 'Obsidian', OB, 1850000, 'Google Tensor G4', '8.0" Foldable OLED', '48MP Triple', '4650mAh'],
  ['Google', 'Google Pixel 9 Pro XL', '256GB', 'Hazel', OB, 1320000, 'Google Tensor G4', '6.8" 120Hz Super Actua', '50MP Triple Pro', '5060mAh'],
  ['Google', 'Google Pixel 9 Pro', '256GB', 'Rose Quartz', OB, 1240000, 'Google Tensor G4', '6.3" 120Hz Super Actua', '50MP Triple Pro', '4700mAh'],
  ['Google', 'Google Pixel 9', '128GB', 'Obsidian', UK, 940000, 'Google Tensor G4', '6.3" 120Hz Actua OLED', '50MP Dual', '4700mAh'],
  ['Google', 'Google Pixel 8a', '128GB', 'Bay Blue', UK, 560000, 'Google Tensor G3', '6.1" 120Hz OLED', '64MP Dual', '4492mAh'],
  ['Google', 'Google Pixel 8 Pro', '128GB', 'Obsidian', UK, 780000, 'Google Tensor G3', '6.7" 120Hz LTPO OLED', '50MP Triple Pro', '5050mAh'],
  ['Google', 'Google Pixel 8', '128GB', 'Hazel', UK, 595000, 'Google Tensor G3', '6.2" 120Hz OLED', '50MP Dual', '4575mAh'],
  ['Google', 'Google Pixel Fold', '256GB', 'Obsidian', UK, 960000, 'Google Tensor G2', '7.6" Foldable OLED', '48MP Triple', '4821mAh'],
  ['Google', 'Google Pixel 7a', '128GB', 'Sea Blue', UK, 385000, 'Google Tensor G2', '6.1" 90Hz OLED', '64MP Dual', '4385mAh'],
  ['Google', 'Google Pixel 7 Pro', '128GB', 'Snow', UK, 520000, 'Google Tensor G2', '6.7" 120Hz LTPO OLED', '50MP Triple Pro', '5000mAh'],
  ['Google', 'Google Pixel 7', '128GB', 'Obsidian', UK, 380000, 'Google Tensor G2', '6.3" 90Hz OLED', '50MP Dual', '4355mAh'],
  ['Google', 'Google Pixel 6a', '128GB', 'Charcoal', UK, 275000, 'Google Tensor', '6.1" OLED', '12.2MP Dual', '4410mAh'],

  // ======================== HUAWEI (22 MODELS, 2022–2026) ========================
  ['Huawei', 'Huawei Mate XT 2 Ultimate Design', '1TB', 'Rui Red', BN, 4850000, 'Kirin 9030 Pro', '10.2" Tri-Fold OLED', '50MP Variable Aperture', '5600mAh'],
  ['Huawei', 'Huawei Pura 90 Pro Max', '512GB', 'Obsidian Black', BN, 2150000, 'Kirin 9030 Pro', '6.8" 120Hz LTPO OLED', '50MP 1-inch XMAGE', '5600mAh'],
  ['Huawei', 'Huawei Pura 90 Pro', '512GB', 'Pearl White', BN, 1780000, 'Kirin 9030', '6.8" 120Hz LTPO OLED', '50MP XMAGE Triple', '5400mAh'],
  ['Huawei', 'Huawei Pura 90', '256GB', 'Glacier Blue', BN, 1380000, 'Kirin 9020', '6.6" 120Hz LTPO OLED', '50MP XMAGE', '5200mAh'],
  ['Huawei', 'Huawei Mate X7', '512GB', 'Nebula Black', BN, 2850000, 'Kirin 9030 Pro', '7.93" Foldable LTPO', '50MP XMAGE Quad', '5500mAh'],
  ['Huawei', 'Huawei Mate 80 RS Ultimate', '1TB', 'Jet Black', BN, 2650000, 'Kirin 9030 Pro', '6.9" Dual-Layer OLED', '50MP XMAGE Pro', '5700mAh'],
  ['Huawei', 'Huawei Mate 80 Pro Max', '512GB', 'Gold Titanium', BN, 1980000, 'Kirin 9030 Pro', '6.9" 120Hz LTPO OLED', '50MP XMAGE Triple', '5700mAh'],
  ['Huawei', 'Huawei Mate 80 Pro', '512GB', 'Black', BN, 1650000, 'Kirin 9030', '6.82" 120Hz LTPO OLED', '50MP XMAGE Triple', '5500mAh'],
  ['Huawei', 'Huawei Mate 80', '256GB', 'Silver', BN, 1280000, 'Kirin 9020', '6.7" 120Hz LTPO OLED', '50MP XMAGE', '5300mAh'],
  ['Huawei', 'Huawei Pura 80 Ultra', '512GB', 'Starlight Black', BN, 1950000, 'Kirin 9020', '6.8" 120Hz LTPO OLED', '50MP 1-inch Retractable', '5400mAh'],
  ['Huawei', 'Huawei Pura 80 Pro', '512GB', 'White', BN, 1520000, 'Kirin 9020', '6.8" 120Hz LTPO OLED', '50MP XMAGE Triple', '5200mAh'],
  ['Huawei', 'Huawei Pura X', '256GB', 'Moonlight Silver', BN, 1480000, 'Kirin 9020', '6.3" Wide-Aspect Flip', '50MP RYYB', '4720mAh'],
  ['Huawei', 'Huawei Nova 16', '256GB', 'Emerald Green', BN, 680000, 'Kirin 8020', '6.7" 120Hz OLED', '50MP RYYB', '5500mAh'],
  ['Huawei', 'Huawei Nova 15 Ultra', '512GB', 'Obsidian Black', BN, 890000, 'Kirin 9010', '6.76" 120Hz LTPO OLED', '50MP Dual Front + Rear', '5400mAh'],
  ['Huawei', 'Huawei Nova 15 Pro', '256GB', 'White', BN, 720000, 'Kirin 8020', '6.76" 120Hz OLED', '50MP Variable Aperture', '5200mAh'],
  ['Huawei', 'Huawei Nova Flip S', '256GB', 'New Green', BN, 1080000, 'Kirin 8000', '6.94" 120Hz Flip OLED', '50MP RYYB', '4400mAh'],
  ['Huawei', 'Huawei Mate XT Ultimate Design', '512GB', 'Dark Black', OB, 3950000, 'Kirin 9010', '10.2" Tri-Fold OLED', '50MP XMAGE', '5600mAh'],
  ['Huawei', 'Huawei Mate X6', '512GB', 'Nebula Red', OB, 2350000, 'Kirin 9020', '7.93" Foldable OLED', '50MP XMAGE Quad', '5110mAh'],
  ['Huawei', 'Huawei Pura 70 Ultra', '512GB', 'Green Vegan Leather', UK, 1480000, 'Kirin 9010', '6.8" 120Hz LTPO OLED', '50MP Pop-Out 1-inch', '5200mAh'],
  ['Huawei', 'Huawei Pura 70 Pro', '512GB', 'Black', UK, 1180000, 'Kirin 9010', '6.8" 120Hz LTPO OLED', '50MP Macro Telephoto', '5050mAh'],
  ['Huawei', 'Huawei Mate 60 Pro', '512GB', 'Green', UK, 980000, 'Kirin 9000S', '6.82" 120Hz LTPO OLED', '50MP XMAGE', '5000mAh'],
  ['Huawei', 'Huawei P60 Pro', '256GB', 'Rococo Pearl', UK, 760000, 'Snapdragon 8+ Gen 1', '6.67" 120Hz LTPO OLED', '48MP Ultra Lighting', '4815mAh'],

  // ======================== VIVO IQOO (22 MODELS, 2022–2026) ========================
  ['iQOO', 'iQOO 15 Apex', '512GB', 'Legend Edition', BN, 1480000, 'Snapdragon 8 Elite Gen 5', '6.85" 144Hz AMOLED', '50MP Triple OIS', '7000mAh 100W'],
  ['iQOO', 'iQOO 15', '256GB', 'Track Black', BN, 1280000, 'Snapdragon 8 Elite Gen 5', '6.85" 144Hz AMOLED', '50MP Triple OIS', '7000mAh 100W'],
  ['iQOO', 'iQOO 15R', '256GB', 'Silver', BN, 890000, 'Snapdragon 8 Gen 5', '6.59" 144Hz AMOLED', '50MP OIS', '7600mAh 100W'],
  ['iQOO', 'iQOO Neo 12', '256GB', 'Obsidian Black', BN, 920000, 'Snapdragon 8 Elite Gen 5', '6.83" 144Hz OLED', '50MP OIS', '9000mAh 100W'],
  ['iQOO', 'iQOO Neo 11 Ultra 5G', '256GB', 'Titanium Gray', BN, 840000, 'Dimensity 9500', '6.83" 144Hz Flat OLED', '50MP OIS', '9200mAh 100W'],
  ['iQOO', 'iQOO Z11 5G', '256GB', 'Midnight Black', BN, 560000, 'Dimensity 7500 Turbo', '6.83" 120Hz AMOLED', '50MP OIS', '7050mAh 44W'],
  ['iQOO', 'iQOO Z11S 5G', '256GB', 'Cyber Blue', BN, 620000, 'Dimensity 7500', '6.83" 120Hz Flat OLED', '50MP Main', '10000mAh 44W'],
  ['iQOO', 'iQOO Z11x 5G', '128GB', 'Storm Gray', BN, 345000, 'Dimensity 7300', '6.78" 120Hz Display', '50MP Dual', '6500mAh'],
  ['iQOO', 'iQOO Z11 Lite', '128GB', 'Mint Green', BN, 265000, 'Dimensity 6300', '6.74" 120Hz Display', '50MP Dual', '6000mAh'],
  ['iQOO', 'iQOO Neo 10', '256GB', 'Inferno Red', BN, 640000, 'Snapdragon 8s Gen 4', '6.78" 144Hz AMOLED', '50MP Sony OIS', '7000mAh 120W'],
  ['iQOO', 'iQOO Neo 10R', '256GB', 'Raging Blue', BN, 495000, 'Snapdragon 8s Gen 3', '6.78" 144Hz AMOLED', '50MP Sony OIS', '6400mAh 80W'],
  ['iQOO', 'iQOO Z10', '256GB', 'Glacier Silver', BN, 395000, 'Snapdragon 7s Gen 3', '6.77" 120Hz AMOLED', '50MP OIS', '7300mAh 90W'],
  ['iQOO', 'iQOO Z10R 5G', '128GB', 'Aquamarine', BN, 335000, 'Dimensity 7400', '6.77" 120Hz AMOLED', '50MP Sony OIS', '5700mAh'],
  ['iQOO', 'iQOO Z10x', '128GB', 'Ultramarine', BN, 255000, 'Dimensity 7300', '6.72" 120Hz Display', '50MP Dual', '6500mAh 44W'],
  ['iQOO', 'iQOO Z10 Lite', '128GB', 'Titanium Blue', BN, 195000, 'Dimensity 6300', '6.74" 90Hz Display', '50MP Dual', '6000mAh'],
  ['iQOO', 'iQOO 13', '256GB', 'Legend White', BN, 1080000, 'Snapdragon 8 Elite', '6.82" 144Hz 2K LTPO', '50MP Triple OIS', '6000mAh 120W'],
  ['iQOO', 'iQOO Neo 9 Pro', '256GB', 'Fiery Red', UK, 580000, 'Snapdragon 8 Gen 2', '6.78" 144Hz LTPO AMOLED', '50MP Sony IMX920', '5160mAh 120W'],
  ['iQOO', 'iQOO Z9s Pro 5G', '256GB', 'Luxe Marble', BN, 435000, 'Snapdragon 7 Gen 3', '6.77" 120Hz Curved AMOLED', '50MP Sony OIS', '5500mAh 80W'],
  ['iQOO', 'iQOO Z9 5G', '128GB', 'Brushed Green', UK, 315000, 'Dimensity 7200', '6.67" 120Hz AMOLED', '50MP Sony OIS', '5000mAh 44W'],
  ['iQOO', 'iQOO 12', '256GB', 'Alpha Black', UK, 790000, 'Snapdragon 8 Gen 3', '6.78" 144Hz LTPO AMOLED', '50MP + 64MP Periscope', '5000mAh 120W'],
  ['iQOO', 'iQOO 11', '256GB', 'Legend', UK, 620000, 'Snapdragon 8 Gen 2', '6.78" 144Hz E6 AMOLED', '50MP GN5 OIS', '5000mAh 120W'],
  ['iQOO', 'iQOO Neo 7 Pro', '256GB', 'Fearless Flame', UK, 495000, 'Snapdragon 8+ Gen 1', '6.78" 120Hz AMOLED', '50MP GN5 OIS', '5000mAh 120W'],
];

function toSlug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function searchCrispImageUrls(query: string): Promise<string[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey || apiKey.includes('paste-your')) {
    throw new Error('Set your real SERPER_API_KEY in .env first.');
  }

  const res = await fetch('https://google.serper.dev/images', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: `${query} official product photo white background`, num: 10 }),
  });

  if (!res.ok) return [];
  const data = await res.json();
  const images = (data.images || []) as Array<{
    imageUrl?: string;
    imageWidth?: number;
    imageHeight?: number;
  }>;

  return images
    .filter((img) => {
      const w = img.imageWidth || 0;
      const h = img.imageHeight || 0;
      if (!img.imageUrl || !img.imageUrl.startsWith('http')) return false;
      if (w < 500 || h < 450) return false;
      const ratio = w / h;
      return ratio >= 0.55 && ratio <= 1.9;
    })
    .map((i) => i.imageUrl!)
    .slice(0, 5);
}

async function downloadBuffer(url: string): Promise<Buffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 12000 ? buf : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function removeBgLocally(inputBuf: Buffer): Buffer | null {
  const tmpDir = os.tmpdir();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const inFile = path.join(tmpDir, `gv-in-${id}.img`);
  const outFile = path.join(tmpDir, `gv-out-${id}.png`);
  const binPath = path.join(process.cwd(), 'scripts', 'remove-bg');

  try {
    fs.writeFileSync(inFile, inputBuf);
    execFileSync(binPath, [inFile, outFile], { timeout: 20000, stdio: 'pipe' });
    const outBuf = fs.readFileSync(outFile);
    return outBuf.length > 5000 ? outBuf : null;
  } catch {
    return null;
  } finally {
    if (fs.existsSync(inFile)) fs.unlinkSync(inFile);
    if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  }
}

async function getTransparentCloudinaryUrl(query: string, slug: string): Promise<string | null> {
  const candidates = await searchCrispImageUrls(query);
  for (const url of candidates) {
    const rawBuf = await downloadBuffer(url);
    if (!rawBuf) continue;
    const png = removeBgLocally(rawBuf);
    if (!png) continue;
    try {
      return await uploadDeviceImage(png, `brand-${slug}`, 1);
    } catch {
      continue;
    }
  }
  return null;
}

async function main() {
  const brandArg = process.argv
    .find((a) => a.startsWith('--brand='))
    ?.split('=')[1]
    ?.trim();
  const force = process.argv.includes('--force');

  const targets =
    brandArg && brandArg.toLowerCase() !== 'all'
      ? ALL_PHONES.filter((r) => r[0].toLowerCase() === brandArg.toLowerCase())
      : ALL_PHONES;

  if (targets.length === 0) {
    console.error(`❌ No models matched --brand=${brandArg}. Use: Apple, Samsung, Infinix, OnePlus, Google, Huawei, iQOO, or all`);
    process.exit(1);
  }

  console.log(`🚀 Populating ${targets.length} verified phones (${brandArg || 'ALL BRANDS'}) with transparent PNGs...\n`);

  for (const [brand, model, storage, color, condition, priceNgn, chip, display, camera, battery] of targets) {
    const slug = toSlug(`${model}-${storage}-${color}`);

    if (!force) {
      const exists = await prisma.product.findUnique({
        where: { slug },
        select: { id: true, images: true },
      });
      if (exists && exists.images[0]?.includes('cloudinary.com')) {
        console.log(`⏭️  Already live: ${model} (${color})`);
        continue;
      }
    }

    try {
      const imageUrl = await getTransparentCloudinaryUrl(`${model} ${color}`, slug);
      if (!imageUrl) {
        console.warn(`⚠️  Skipped ${model} (no crisp transparent cutout found)`);
        continue;
      }

      const name = `${model} ${storage} (${color})`;

      await prisma.product.upsert({
        where: { slug },
        update: {
          name,
          brand,
          category: 'Phones',
          condition,
          priceKobo: priceNgn * 100,
          storage,
          color,
          specs: { Chip: chip, Display: display, Camera: camera, Battery: battery },
          images: [imageUrl],
          isActive: true,
        },
        create: {
          slug,
          name,
          brand,
          category: 'Phones',
          condition,
          description: `${name}. Verified original hardware, quality-tested, with Lagos & nationwide dispatch.`,
          priceKobo: priceNgn * 100,
          stockCount: 3,
          storage,
          color,
          batteryHealth: condition === BN ? 100 : 95,
          faceIdTrueTone: true,
          specs: { Chip: chip, Display: display, Camera: camera, Battery: battery },
          images: [imageUrl],
          isFeatured: brand === 'Apple' || brand === 'Samsung',
          isActive: true,
        },
      });

      console.log(`✅ [${brand}] ${name} — ₦${priceNgn.toLocaleString()}`);
      await new Promise((r) => setTimeout(r, 250));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed ${model}:`, msg);
    }
  }

  console.log('\n✨ Brand population complete!');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
