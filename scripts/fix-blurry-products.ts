import 'dotenv/config';
import { PrismaClient, Condition } from '@prisma/client';
import { uploadImageFromUrl } from '../src/lib/cloudinary';

const prisma = new PrismaClient();

async function findHighResImage(query: string): Promise<string | null> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey || apiKey.includes('paste-your')) {
    throw new Error('Set your real SERPER_API_KEY in .env to fetch sharp high-res images.');
  }

  const res = await fetch('https://google.serper.dev/images', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: `${query} official product image white background`,
      num: 10,
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const images = (data.images || []) as Array<{
    imageUrl?: string;
    imageWidth?: number;
    imageHeight?: number;
  }>;

  // Strictly reject tiny blurry thumbnails (< 650px)
  const crisp = images.filter(
    (img) =>
      img.imageUrl &&
      img.imageUrl.startsWith('http') &&
      (img.imageWidth || 0) >= 650 &&
      (img.imageHeight || 0) >= 500
  );

  return crisp[0]?.imageUrl || images[0]?.imageUrl || null;
}

async function ensurePs5Pad() {
  const slug = 'sony-ps5-dualsense-wireless-controller-white-brand-new';
  await prisma.product.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      name: 'Sony PS5 DualSense Wireless Controller (White)',
      brand: 'Sony',
      category: 'Gaming (PS5)',
      condition: Condition.BRAND_NEW,
      description:
        'Official PlayStation 5 DualSense wireless controller with haptic feedback and adaptive triggers.',
      priceKobo: 12500000,
      stockCount: 8,
      storage: 'Standard',
      color: 'White',
      faceIdTrueTone: false,
      specs: {
        Chip: 'DualSense Haptics',
        Display: 'Touchpad + Light Bar',
        Camera: 'Built-in Mic',
        Battery: 'USB-C Rechargeable',
      },
      images: ['/posters/ps5-pro.webp'],
      isFeatured: true,
      isActive: true,
    },
  });
}

async function main() {
  await ensurePs5Pad();

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isFeatured: true,
      brand: { in: ['Apple', 'Samsung', 'Sony', 'JBL'] },
    },
    orderBy: { priceKobo: 'desc' },
    take: 30,
  });

  console.log(`🔍 Upgrading ${products.length} featured product images to sharp HD (>= 650px)...\n`);

  for (const p of products) {
    try {
      const searchName = p.name.replace(/\(.*?\)/g, '').trim();
      const hdUrl = await findHighResImage(`${searchName} ${p.color || ''}`);
      if (!hdUrl) {
        console.warn(`⚠️ No HD image found for ${p.name}`);
        continue;
      }

      const cloudUrl = await uploadImageFromUrl(hdUrl, `hd-${p.slug}`);
      await prisma.product.update({
        where: { id: p.id },
        data: { images: [cloudUrl] },
      });

      console.log(`✅ HD Sharp: ${p.name}`);
      await new Promise((r) => setTimeout(r, 350));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Skipped ${p.name}:`, msg);
    }
  }

  console.log('\n✨ HD image upgrade complete!');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
