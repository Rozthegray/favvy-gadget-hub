import 'dotenv/config';
import { PrismaClient, Condition, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin@2026', 10);

  await prisma.user.upsert({
    where: { email: 'admin@gadgetvault.ng' },
    update: {},
    create: {
      email: 'admin@gadgetvault.ng',
      phone: '+2348000000000',
      name: 'Chief Admin',
      hashed_password: adminPassword,
      role: Role.ADMIN,
    },
  });

  await prisma.siteSetting.upsert({
    where: { id: 'global' },
    update: {},
    create: {
      id: 'global',
      storeName: 'GadgetVault NG',
      whatsappNumber: '2348000000000',
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'GadgetVault Technologies Ltd',
      deliveryZonesJson: {
        'Lagos Mainland': 350000,
        'Lagos Island': 500000,
        'Abuja / PH': 850000,
        'Other States': 1000000,
      },
      announcementBanner:
        'Same-Day Lagos Dispatch • 30-Day UK-Used Warranty Included',
    },
  });

  const sampleProducts = [
    {
      slug: 'iphone-15-pro-max-256gb-natural-titanium-uk-used',
      name: 'iPhone 15 Pro Max 256GB (Natural Titanium)',
      brand: 'Apple',
      category: 'Phones',
      condition: Condition.UK_USED_GRADE_A,
      description:
        'Clean factory unlocked UK-used unit. Original battery & display, FaceID & TrueTone 100% active.',
      priceKobo: 148000000,
      costPriceKobo: 135000000,
      stockCount: 2,
      batteryHealth: 96,
      storage: '256GB',
      ram: '8GB',
      color: 'Natural Titanium',
      simType: 'Physical + eSIM',
      faceIdTrueTone: true,
      imeiLast4: '8841',
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80',
      ],
      specs: {
        Chip: 'A17 Pro',
        Display: '6.7" 120Hz OLED',
        Camera: '48MP + 5x Telephoto',
        Battery: '96% Health',
      },
    },
    {
      slug: 'macbook-pro-14-m3-pro-18gb-512gb-space-black',
      name: 'MacBook Pro 14" M3 Pro (18GB / 512GB)',
      brand: 'Apple',
      category: 'Laptops',
      condition: Condition.OPEN_BOX,
      description:
        'Open-box Space Black M3 Pro with only 6 battery cycles. Original MagSafe 3 charger included.',
      priceKobo: 265000000,
      costPriceKobo: 242000000,
      stockCount: 2,
      batteryHealth: 100,
      storage: '512GB SSD',
      ram: '18GB',
      color: 'Space Black',
      faceIdTrueTone: true,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
      ],
      specs: {
        Chip: 'Apple M3 Pro',
        Display: '14.2" Liquid Retina XDR',
        Camera: '1080p FaceTime HD',
        Battery: '100% (6 Cycles)',
      },
    },
    {
      slug: 'ipad-pro-m4-11-inch-256gb-wifi-space-black',
      name: 'iPad Pro 11" M4 256GB (Wi-Fi)',
      brand: 'Apple',
      category: 'iPads & Tablets',
      condition: Condition.BRAND_NEW,
      description:
        'Ultra-thin Tandem OLED display powered by the Apple M4 chip. Factory sealed.',
      priceKobo: 158000000,
      costPriceKobo: 145000000,
      stockCount: 3,
      batteryHealth: 100,
      storage: '256GB',
      color: 'Space Black',
      faceIdTrueTone: true,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&q=80',
      ],
      specs: {
        Chip: 'Apple M4',
        Display: '11" Ultra Retina XDR',
        Camera: '12MP Wide',
        Battery: '100% New',
      },
    },
    {
      slug: 'sony-playstation-5-slim-disc-edition-1tb',
      name: 'Sony PlayStation 5 Slim (Disc Edition 1TB)',
      brand: 'Sony',
      category: 'Gaming (PS5)',
      condition: Condition.BRAND_NEW,
      description:
        'Brand new PS5 Slim 1TB with DualSense wireless controller and 4K 120Hz HDR gaming.',
      priceKobo: 88000000,
      costPriceKobo: 79000000,
      stockCount: 4,
      storage: '1TB SSD',
      color: 'White / Black',
      faceIdTrueTone: false,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800&q=80',
      ],
      specs: {
        Chip: 'AMD Ryzen Zen 2',
        Display: 'Up to 4K 120Hz',
        Camera: 'N/A',
        Battery: 'DualSense Included',
      },
    },
    {
      slug: 'apple-watch-ultra-2-49mm-titanium-alpine-loop',
      name: 'Apple Watch Ultra 2 (49mm Titanium)',
      brand: 'Apple',
      category: 'Apple Watches',
      condition: Condition.UK_USED_GRADE_A,
      description:
        'Rugged 49mm aerospace-grade titanium case with 3000-nit display and GPS + Cellular.',
      priceKobo: 95000000,
      costPriceKobo: 84000000,
      stockCount: 2,
      batteryHealth: 98,
      storage: '64GB',
      color: 'Natural Titanium',
      faceIdTrueTone: false,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&q=80',
      ],
      specs: {
        Chip: 'Apple S9 SiP',
        Display: '49mm 3000-nit OLED',
        Camera: 'N/A',
        Battery: '98% (Up to 36h)',
      },
    },
    {
      slug: 'airpods-pro-2nd-gen-usb-c-magsafe',
      name: 'AirPods Pro (2nd Gen, USB-C MagSafe)',
      brand: 'Apple',
      category: 'AirPods & Audio',
      condition: Condition.BRAND_NEW,
      description:
        'Active Noise Cancellation, Adaptive Audio, and Precision Finding MagSafe USB-C case.',
      priceKobo: 34000000,
      costPriceKobo: 29500000,
      stockCount: 6,
      color: 'White',
      faceIdTrueTone: false,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=800&q=80',
      ],
      specs: {
        Chip: 'Apple H2',
        Display: 'N/A',
        Camera: 'N/A',
        Battery: 'Up to 30h with Case',
      },
    },
    {
      slug: 'jbl-partybox-encore-essential-portable-speaker',
      name: 'JBL PartyBox Encore Essential (100W)',
      brand: 'JBL',
      category: 'Speakers',
      condition: Condition.BRAND_NEW,
      description:
        '100W JBL Original Pro Sound with dynamic light show, IPX4 splashproof build, and wired mic input.',
      priceKobo: 42000000,
      costPriceKobo: 36500000,
      stockCount: 3,
      color: 'Black',
      faceIdTrueTone: false,
      isFeatured: true,
      images: [
        'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=80',
      ],
      specs: {
        Chip: 'JBL Pro DSP',
        Display: 'Dynamic LED Ring',
        Camera: 'N/A',
        Battery: '6 Hours Playtime',
      },
    },
    {
      slug: 'anker-maggo-qi2-15w-magnetic-powerbank-10000mah',
      name: 'Anker MagGo Qi2 15W 10,000mAh Power Bank',
      brand: 'Anker',
      category: 'Accessories',
      condition: Condition.BRAND_NEW,
      description:
        'Qi2-certified 15W fast magnetic wireless charging with smart digital display and kickstand.',
      priceKobo: 7500000,
      costPriceKobo: 6100000,
      stockCount: 8,
      color: 'Black',
      faceIdTrueTone: false,
      isFeatured: false,
      images: [
        'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=800&q=80',
      ],
      specs: {
        Chip: 'Anker PowerIQ 3.0',
        Display: 'Smart Status Screen',
        Camera: 'N/A',
        Battery: '10,000mAh (Qi2 15W)',
      },
    },
  ];

  for (const product of sampleProducts) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
