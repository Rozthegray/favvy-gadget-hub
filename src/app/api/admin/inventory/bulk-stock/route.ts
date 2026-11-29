import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Condition } from '@prisma/client';
import { z } from 'zod';
import crypto from 'crypto';

const BulkStockSchema = z.object({
  masterDeviceId: z.string().min(1),
  customBrand: z.string().min(1).optional(),
  customTitle: z.string().min(1).optional(),
  customDescription: z.string().optional(),
  customSpecs: z.record(z.string(), z.string()).optional(),
  category: z.string().min(1).optional(),
  condition: z.enum([
    'BRAND_NEW',
    'OPEN_BOX',
    'UK_USED_GRADE_A',
    'UK_USED_GRADE_B',
  ]),
  storage: z.string().min(1),
  priceNgn: z.number().positive(),
  batteryHealth: z.number().int().min(50).max(100).optional(),
  customPhotoUrl: z.string().min(1).optional(),
  colorStocks: z
    .array(
      z.object({
        colorName: z.string().min(1),
        imageUrl: z.string().optional().default(''),
        qty: z.number().int().nonnegative(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = BulkStockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid stock payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const activeColors = data.colorStocks.filter((c) => c.qty > 0);
    if (activeColors.length === 0) {
      return NextResponse.json(
        { error: 'Enter quantity for at least one color' },
        { status: 400 }
      );
    }

    const master = await prisma.masterDevice.findUnique({
      where: { id: data.masterDeviceId },
    });
    if (!master) {
      return NextResponse.json(
        { error: 'Master device not found' },
        { status: 404 }
      );
    }

    const finalBrand = (data.customBrand || master.brand).trim();
    const baseTitle = (data.customTitle || master.modelName).trim();
    const finalCategory = data.category || master.category;
    const finalSpecs =
      data.customSpecs ||
      (master.specsJson as Record<string, string>) || {
        Chip: 'Verified',
        Display: 'OLED / Retina',
        Camera: 'Pro System',
        Battery: 'Tested OK',
      };
    const priceKobo = Math.round(data.priceNgn * 100);
    const batchRef = crypto.randomUUID().slice(0, 8).toUpperCase();
    const fallbackImg =
      data.customPhotoUrl ||
      (Array.isArray(master.officialColors)
        ? (master.officialColors as Array<{ imageUrl?: string }>).find(
            (c) => c.imageUrl
          )?.imageUrl
        : '') ||
      '/showcase/apple-iphone-18-pro-max.png';

    const updatedProducts = await prisma.$transaction(
      async (tx) => {
        const saved = [];

        for (const item of activeColors) {
          const slug =
            `${baseTitle}-${data.storage}-${item.colorName}-${data.condition}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');

          const finalImage =
            data.customPhotoUrl || item.imageUrl || fallbackImg;
          const displayName = `${baseTitle} ${data.storage} (${item.colorName})`;
          const finalDesc =
            data.customDescription ||
            `${displayName} by ${finalBrand}. Verified specs and quality tested.`;

          const product = await tx.product.upsert({
            where: { slug },
            update: {
              brand: finalBrand,
              name: displayName,
              category: finalCategory,
              description: finalDesc,
              specs: finalSpecs,
              priceKobo,
              stockCount: { increment: item.qty },
              images: [finalImage],
              isActive: true,
              ...(data.batteryHealth
                ? { batteryHealth: data.batteryHealth }
                : {}),
            },
            create: {
              masterDeviceId: master.id,
              slug,
              name: displayName,
              brand: finalBrand,
              category: finalCategory,
              condition: data.condition as Condition,
              description: finalDesc,
              priceKobo,
              stockCount: item.qty,
              storage: data.storage,
              color: item.colorName,
              batteryHealth: data.batteryHealth,
              specs: finalSpecs,
              images: [finalImage],
              isFeatured: true,
              isActive: true,
            },
          });

          await tx.stockMovement.create({
            data: {
              sourceRefId: `RESTOCK:${batchRef}:${product.id}`,
              productId: product.id,
              type: 'RESTOCK',
              qtyDelta: item.qty,
              unitValueKobo: priceKobo,
              note: `Quick Restock & Create (${finalBrand} +${item.qty} ${item.colorName})`,
            },
          });

          saved.push(product);
        }

        return saved;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json(
      { ok: true, count: updatedProducts.length, products: updatedProducts },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save stock';
    console.error('BULK STOCK ERROR:', err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
