import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

  const inferredBrand = /\b(iphone|ipad|macbook|airpods|apple|watch)\b/i.test(q)
    ? 'Apple'
    : /\b(samsung|galaxy)\b/i.test(q)
    ? 'Samsung'
    : /\b(pixel|google)\b/i.test(q)
    ? 'Google'
    : /\b(ps5|playstation|dualsense)\b/i.test(q)
    ? 'Sony'
    : q.split(/\s+/)[0] || 'Gadget';

  results.push({
    source: 'AI_FALLBACK',
    externalId: `custom-${cleanSlug}`,
    slug: cleanSlug || 'new-gadget',
    brand: inferredBrand,
    modelName: q,
    thumbnail: '/showcase/apple-iphone-18-pro-max.png',
    rawQuery: q,
  });

  return NextResponse.json({ results });
}
