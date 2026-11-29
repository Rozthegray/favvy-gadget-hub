import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Condition } from '@prisma/client';
import { z } from 'zod';
import crypto from 'crypto';

const BulkStockSchema = z.object({
  masterDeviceId: z.string().min(1),
  category: z.string().min(1).optional(),
  condition: z.enum([
    'BRAND_NEW',
    'OPEN_BOX',
    'UK_USED_GRADE_A',
    'UK_USED_GRADE_B',
  ]),
  storage: z.string().min(2),
  priceNgn: z.number().positive(),
  batteryHealth: z.number().int().min(50).max(100).optional(),
  customPhotoUrl: z.string().url().optional(),
  colorStocks: z
    .array(
      z.object({
        colorName: z.string().min(1),
        imageUrl: z.string().url(),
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

    const finalCategory = data.category || master.category;
    const priceKobo = Math.round(data.priceNgn * 100);
    const batchRef = crypto.randomUUID().slice(0, 8).toUpperCase();

    const updatedProducts = await prisma.$transaction(
      async (tx) => {
        const saved = [];

        for (const item of activeColors) {
          const slug =
            `${master.slug}-${data.storage}-${item.colorName}-${data.condition}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');

          const finalImage = data.customPhotoUrl || item.imageUrl;

          const product = await tx.product.upsert({
            where: { slug },
            update: {
              category: finalCategory,
              priceKobo,
              stockCount: { increment: item.qty },
              images: [finalImage],
              ...(data.batteryHealth
                ? { batteryHealth: data.batteryHealth }
                : {}),
            },
            create: {
              masterDeviceId: master.id,
              slug,
              name: `${master.modelName} ${data.storage} (${item.colorName})`,
              brand: master.brand,
              category: finalCategory,
              condition: data.condition as Condition,
              description: `${master.modelName} (${data.storage}, ${item.colorName}). Verified specs and quality tested.`,
              priceKobo,
              stockCount: item.qty,
              storage: data.storage,
              color: item.colorName,
              batteryHealth: data.batteryHealth,
              specs: master.specsJson as object,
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
              note: `Auto-hydrated restock (+${item.qty} ${item.colorName})`,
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
