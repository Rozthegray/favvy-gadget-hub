import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface OfficialColor {
  name: string;
  hex: string;
  imageUrl?: string;
}

function fallbackHex(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes('black') || c.includes('obsidian') || c.includes('midnight') || c.includes('graphite')) return '#18181B';
  if (c.includes('white') || c.includes('starlight') || c.includes('silver') || c.includes('porcelain')) return '#F4F4F5';
  if (c.includes('gold') || c.includes('desert') || c.includes('yellow') || c.includes('amber')) return '#D4AF37';
  if (c.includes('blue') || c.includes('ultramarine') || c.includes('sierra')) return '#2563EB';
  if (c.includes('green') || c.includes('teal') || c.includes('alpine')) return '#16A34A';
  if (c.includes('purple') || c.includes('violet') || c.includes('lavender')) return '#7C3AED';
  if (c.includes('pink') || c.includes('red') || c.includes('rose') || c.includes('coral')) return '#E11D48';
  return '#A6A29A';
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: { masterDevice: true },
  });

  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  const siblings = product.masterDeviceId
    ? await prisma.product.findMany({
        where: {
          masterDeviceId: product.masterDeviceId,
          isActive: true,
        },
        orderBy: [{ stockCount: 'desc' }, { createdAt: 'asc' }],
      })
    : [product];

  const officialColors =
    (product.masterDevice?.officialColors as unknown as OfficialColor[]) || [];

  const colorOptions = siblings.map((item) => {
    const colorName = item.color || 'Standard';
    const matchedOfficial = officialColors.find(
      (oc) => oc.name.toLowerCase() === colorName.toLowerCase()
    );

    return {
      productId: item.id,
      slug: item.slug,
      name: item.name,
      colorName,
      colorHex: matchedOfficial?.hex || fallbackHex(colorName),
      image: item.images[0] || matchedOfficial?.imageUrl || '',
      priceKobo: item.priceKobo,
      stockCount: item.stockCount,
      storage: item.storage,
      condition: item.condition,
      batteryHealth: item.batteryHealth,
    };
  });

  const excludeIds = siblings.map((s) => s.id);

  // Pull similar products (same brand & category first, then same category by closest price)
  const candidates = await prisma.product.findMany({
    where: {
      isActive: true,
      category: product.category,
      id: { notIn: excludeIds },
    },
    take: 24,
  });

  const similarProducts = candidates
    .sort((a, b) => {
      const sameBrandA = a.brand === product.brand ? 0 : 1;
      const sameBrandB = b.brand === product.brand ? 0 : 1;
      if (sameBrandA !== sameBrandB) return sameBrandA - sameBrandB;
      return (
        Math.abs(a.priceKobo - product.priceKobo) -
        Math.abs(b.priceKobo - product.priceKobo)
      );
    })
    .slice(0, 4);

  return NextResponse.json({ product, colorOptions, similarProducts });
}
