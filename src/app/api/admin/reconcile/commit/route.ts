import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Condition, MovementType } from '@prisma/client';
import { z } from 'zod';
import crypto from 'crypto';

const CommitRowSchema = z.object({
  lineIndex: z.number().int().nonnegative(),
  approved: z.boolean(),
  createNewProduct: z.boolean().optional(),
  newProductName: z.string().optional(),
  newProductBrand: z.string().optional(),
  newProductCategory: z.string().optional(),
  newProductCondition: z
    .enum(['BRAND_NEW', 'OPEN_BOX', 'UK_USED_GRADE_A', 'UK_USED_GRADE_B'])
    .optional(),
  newStorage: z.string().optional(),
  newColor: z.string().optional(),
  newPriceNgn: z.number().nonnegative().optional(),
  sourceType: z.string().optional(),
  action: z.string().optional(),
  rawText: z.string().optional(),
  matchedProductId: z.string().optional(),
  matchedProductName: z.string().optional(),
  color: z.string().optional(),
  photoQty: z.number().int().optional(),
  qtyDelta: z.number().int().optional(),
  unitValueKobo: z.number().int().optional(),
});

const CommitSchema = z.object({
  batchId: z.string().min(1),
  rows: z.array(CommitRowSchema),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CommitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid commit payload' },
        { status: 400 }
      );
    }

    const { batchId, rows } = parsed.data;
    const approvedRows = rows.filter((r) => r.approved);

    if (approvedRows.length === 0) {
      return NextResponse.json(
        { error: 'Select at least one row to sync' },
        { status: 400 }
      );
    }

    let committedCount = 0;

    await prisma.$transaction(
      async (tx) => {
        for (const row of approvedRows) {
          if (row.matchedProductId) {
            const delta = row.qtyDelta ?? 0;
            const existing = await tx.product.findUnique({
              where: { id: row.matchedProductId },
            });
            if (!existing) continue;

            const nextStock = Math.max(0, existing.stockCount + delta);
            await tx.product.update({
              where: { id: existing.id },
              data: { stockCount: nextStock },
            });

            const movementType: MovementType =
              row.sourceType === 'TALLY'
                ? 'MANUAL_ADJUST'
                : delta < 0
                ? 'SALE_WALKIN'
                : 'RESTOCK';

            await tx.stockMovement.create({
              data: {
                sourceRefId: `RECON:${batchId}:${row.lineIndex}:${crypto.randomUUID().slice(0, 6)}`,
                batchId,
                productId: existing.id,
                type: movementType,
                qtyDelta: delta,
                unitValueKobo: row.unitValueKobo || existing.priceKobo,
                note: `Notebook Sync: "${row.rawText || existing.name}"`,
              },
            });

            committedCount += 1;
          } else {
            const title = (
              row.newProductName ||
              row.matchedProductName ||
              row.rawText ||
              'New Gadget'
            ).trim();
            const brand =
              (row.newProductBrand || title.split(/\s+/)[0] || 'Apple').trim();
            const category = row.newProductCategory || 'Phones';
            const condition = (row.newProductCondition ||
              'UK_USED_GRADE_A') as Condition;
            const qty = Math.max(1, row.photoQty ?? Math.abs(row.qtyDelta || 1));
            const priceKobo =
              row.newPriceNgn && row.newPriceNgn > 0
                ? Math.round(row.newPriceNgn * 100)
                : row.unitValueKobo && row.unitValueKobo > 0
                ? row.unitValueKobo
                : 25000000;

            const slug = `${title}-${Date.now().toString().slice(-5)}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');

            const created = await tx.product.create({
              data: {
                name: title,
                slug,
                brand,
                category,
                condition,
                description: `${title}. Added via Notebook Sync from "${row.rawText || title}".`,
                priceKobo,
                stockCount: qty,
                storage: row.newStorage || undefined,
                color: row.newColor || row.color || undefined,
                specs: {
                  Chip: 'Verified',
                  Display: 'Original',
                  Camera: 'Tested',
                  Battery: 'Verified',
                },
                images: ['/posters/iphone-18-pro.jpg'],
                isFeatured: true,
                isActive: true,
              },
            });

            await tx.stockMovement.create({
              data: {
                sourceRefId: `RECON_NEW:${batchId}:${row.lineIndex}:${created.id}`,
                batchId,
                productId: created.id,
                type: 'RESTOCK',
                qtyDelta: qty,
                unitValueKobo: priceKobo,
                note: `New product via Notebook Sync: "${row.rawText || title}"`,
              },
            });

            committedCount += 1;
          }
        }

        await tx.reconciliationBatch.updateMany({
          where: { id: batchId },
          data: { status: 'COMMITTED', committedAt: new Date() },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ ok: true, committedCount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Commit failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
