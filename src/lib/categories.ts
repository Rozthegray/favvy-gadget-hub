export const GADGET_CATEGORIES = [
  'Phones',
  'Laptops & MacBooks',
  'iPads & Tablets',
  'Gaming (PS5)',
  'Smart Glasses',
  'Headsets & Audio',
  'Apple Watches',
  'Speakers',
  'Accessories',
  'Smart TVs',
] as const;

export type GadgetCategory = (typeof GADGET_CATEGORIES)[number];

export const STORAGE_TIERS = [
  '64GB',
  '128GB',
  '256GB',
  '512GB',
  '1TB',
  '2TB',
  'Standard',
] as const;

export type StorageTier = (typeof STORAGE_TIERS)[number];
