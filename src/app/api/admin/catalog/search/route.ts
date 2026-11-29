import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export function detectBrandAndCategory(query: string): {
  brand: string;
  category: string;
} {
  const q = query.toLowerCase();

  // Brand detection across phones, tablets, laptops, gaming, and audio
  let brand = 'Generic';
  if (/\b(iphone|ipad|macbook|airpods|apple watch|apple)\b/i.test(q)) {
    brand = 'Apple';
  } else if (/\b(samsung|galaxy)\b/i.test(q)) {
    brand = 'Samsung';
  } else if (/\b(lenovo|legion|y700|thinkpad|ideapad)\b/i.test(q)) {
    brand = 'Lenovo';
  } else if (/\b(pixel|google)\b/i.test(q)) {
    brand = 'Google';
  } else if (/\b(ps5|playstation|dualsense|wh-1000|sony)\b/i.test(q)) {
    brand = 'Sony';
  } else if (/\b(macbook|dell|xps|latitude|hp|pavilion|elitebook|spectre|asus|rog|zenbook|msi|acer|huawei matebook)\b/i.test(q)) {
    if (/\bdell\b/i.test(q)) brand = 'Dell';
    else if (/\bhp\b/i.test(q)) brand = 'HP';
    else if (/\basus\b/i.test(q)) brand = 'ASUS';
    else if (/\bmsi\b/i.test(q)) brand = 'MSI';
    else if (/\bacer\b/i.test(q)) brand = 'Acer';
    else if (/\bhuawei\b/i.test(q)) brand = 'Huawei';
    else brand = 'Lenovo';
  } else if (/\b(oneplus)\b/i.test(q)) {
    brand = 'OnePlus';
  } else if (/\b(iqoo)\b/i.test(q)) {
    brand = 'iQOO';
  } else if (/\b(vivo)\b/i.test(q)) {
    brand = 'Vivo';
  } else if (/\b(xiaomi|redmi|poco)\b/i.test(q)) {
    brand = /\bpoco\b/i.test(q) ? 'Poco' : /\bredmi\b/i.test(q) ? 'Redmi' : 'Xiaomi';
  } else if (/\b(infinix)\b/i.test(q)) {
    brand = 'Infinix';
  } else if (/\b(tecno)\b/i.test(q)) {
    brand = 'Tecno';
  } else if (/\b(itel)\b/i.test(q)) {
    brand = 'Itel';
  } else if (/\b(oppo)\b/i.test(q)) {
    brand = 'Oppo';
  } else if (/\b(realme)\b/i.test(q)) {
    brand = 'Realme';
  } else if (/\b(honor)\b/i.test(q)) {
    brand = 'Honor';
  } else if (/\b(huawei)\b/i.test(q)) {
    brand = 'Huawei';
  } else if (/\b(nothing)\b/i.test(q)) {
    brand = 'Nothing';
  } else if (/\b(redmagic|nubia)\b/i.test(q)) {
    brand = 'RedMagic';
  } else if (/\b(meta|ray-ban)\b/i.test(q)) {
    brand = 'Meta';
  } else if (/\b(jbl)\b/i.test(q)) {
    brand = 'JBL';
  } else if (/\b(beats)\b/i.test(q)) {
    brand = 'Beats';
  } else if (/\b(xbox)\b/i.test(q)) {
    brand = 'Xbox';
  } else {
    const firstWord = query.trim().split(/\s+/)[0] || 'Gadget';
    brand = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  }

  // Category detection
  let category = 'Phones';
  if (/\b(ps5|playstation|xbox|console|controller|dualsense|gaming)\b/i.test(q)) {
    category = 'Gaming (PS5)';
  } else if (/\b(macbook|laptop|notebook|thinkpad|ideapad|pavilion|xps|zenbook|rog|elitebook)\b/i.test(q)) {
    category = 'Laptops & MacBooks';
  } else if (/\b(ipad|tab|tablet|y700|galaxy tab|surface)\b/i.test(q)) {
    category = 'iPads & Tablets';
  } else if (/\b(watch|ultra 2|series 9|series 10|galaxy watch)\b/i.test(q)) {
    category = 'Apple Watches';
  } else if (/\b(speaker|jbl|flip|charge|partybox|soundbar)\b/i.test(q)) {
    category = 'Speakers';
  } else if (/\b(airpods|headset|headphone|earbud|buds|xm5|xm6|beats)\b/i.test(q)) {
    category = 'Headsets & Audio';
  }

  return { brand, category };
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const tokens = q
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1 && !/^\d+(gb|tb)$/i.test(t));

  const [masters, products] = await Promise.all([
    prisma.masterDevice.findMany({
      where: {
        OR: [
          { modelName: { contains: q, mode: 'insensitive' } },
          { brand: { contains: q, mode: 'insensitive' } },
          ...(tokens.length > 0
            ? tokens.map((tok) => ({
                modelName: { contains: tok, mode: 'insensitive' as const },
              }))
            : []),
        ],
      },
      take: 6,
    }),
    prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { brand: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 6,
    }),
  ]);

  const results: Array<{
    source: 'LOCAL_CACHE' | 'AI_FALLBACK';
    externalId: string;
    slug: string;
    brand: string;
    modelName: string;
    thumbnail?: string;
    rawQuery?: string;
  }> = [];

  for (const m of masters) {
    const colors = Array.isArray(m.officialColors)
      ? (m.officialColors as Array<{ imageUrl?: string }>)
      : [];
    results.push({
      source: 'LOCAL_CACHE',
      externalId: m.id,
      slug: m.slug,
      brand: m.brand,
      modelName: m.modelName,
      thumbnail: colors.find((c) => c.imageUrl)?.imageUrl,
      rawQuery: q,
    });
  }

  for (const p of products) {
    if (!results.some((r) => r.modelName.toLowerCase() === p.name.toLowerCase())) {
      results.push({
        source: 'LOCAL_CACHE',
        externalId: p.id,
        slug: p.slug,
        brand: p.brand,
        modelName: p.name,
        thumbnail: p.images[0],
        rawQuery: q,
      });
    }
  }

  const cleanSlug = q
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const detected = detectBrandAndCategory(q);

  results.push({
    source: 'AI_FALLBACK',
    externalId: `custom-${cleanSlug}`,
    slug: cleanSlug || 'new-gadget',
    brand: detected.brand,
    modelName: q,
    thumbnail: '/showcase/apple-iphone-18-pro-max.png',
    rawQuery: q,
  });

  return NextResponse.json({ results });
}
