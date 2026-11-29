import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import { recordStockMovement } from '@/lib/ledger';
import { Condition } from '@prisma/client';
import crypto from 'crypto';

async function requireAdmin() {
  const session = await getServerSession();
  if (!session || (session.role !== 'ADMIN' && session.role !== 'STAFF')) {
    return null;
  }
  return session;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await req.json();

    // 1. One-tap "-1 Paid" deduction (writes SALE_PERSON to ledger atomically)
    if (body.action === 'MARK_PAID_SALE') {
      const product = await prisma.product.findUnique({ where: { id } });
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }

      const refId = `INV-PAID-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      await recordStockMovement({
        sourceRefId: refId,
        productId: id,
        type: 'SALE_PERSON',
        qtyDelta: -1,
        unitValueKobo: product.priceKobo,
        note: body.note || `Marked paid (-1) by ${session.name}`,
      });

      const updated = await prisma.product.findUnique({ where: { id } });
      return NextResponse.json({ ok: true, product: updated });
    }

    // 2. One-tap "+1 Restock"
    if (body.action === 'QUICK_RESTOCK') {
      const product = await prisma.product.findUnique({ where: { id } });
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }

      const refId = `INV-ADD-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      await recordStockMovement({
        sourceRefId: refId,
        productId: id,
        type: 'RESTOCK',
        qtyDelta: 1,
        unitValueKobo: product.priceKobo,
        note: `Quick +1 restock by ${session.name}`,
      });

      const updated = await prisma.product.findUnique({ where: { id } });
      return NextResponse.json({ ok: true, product: updated });
    }

    // 3. Full Item Edit (Specs, Color, Storage, Face ID, Battery Health, SIM, Stock)
    const updated = await prisma.$transaction(
      async (tx) => {
        const locked = await tx.$queryRaw<
          Array<{ id: string; stockCount: number; priceKobo: number }>
        >`
          SELECT id, "stockCount", "priceKobo" FROM "Product" WHERE id = ${id} FOR UPDATE
        `;
        const current = locked[0];
        if (!current) throw new Error('Product not found');

        const nextPriceKobo =
          body.priceNgn !== undefined && Number(body.priceNgn) > 0
            ? Math.round(Number(body.priceNgn) * 100)
            : current.priceKobo;

        const nextStockCount =
          body.stockCount !== undefined
            ? Math.max(0, Math.floor(Number(body.stockCount)))
            : current.stockCount;

        const qtyDelta = nextStockCount - current.stockCount;

        const saved = await tx.product.update({
          where: { id },
          data: {
            ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
            ...(body.color !== undefined
              ? { color: body.color ? String(body.color).trim() : null }
              : {}),
            ...(body.storage !== undefined
              ? { storage: body.storage ? String(body.storage).trim() : null }
              : {}),
            ...(body.condition !== undefined
              ? { condition: body.condition as Condition }
              : {}),
            ...(body.batteryHealth !== undefined
              ? {
                  batteryHealth:
                    body.batteryHealth === '' || body.batteryHealth === null
                      ? null
                      : Math.min(100, Math.max(1, Math.floor(Number(body.batteryHealth)))),
                }
              : {}),
            ...(body.faceIdTrueTone !== undefined
              ? { faceIdTrueTone: Boolean(body.faceIdTrueTone) }
              : {}),
            ...(body.simType !== undefined
              ? { simType: body.simType ? String(body.simType).trim() : null }
              : {}),
            ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
            priceKobo: nextPriceKobo,
            stockCount: nextStockCount,
          },
        });

        if (qtyDelta !== 0) {
          await tx.stockMovement.create({
            data: {
              sourceRefId: `ADJ-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
              productId: id,
              type: 'ADJUSTMENT',
              qtyDelta,
              unitValueKobo: nextPriceKobo,
              note: `Manual inventory adjustment by ${session.name}`,
            },
          });
        }

        return saved;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ ok: true, product: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update item';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      // Soft-archive if orders reference this product
      await prisma.product.update({
        where: { id },
        data: { isActive: false, stockCount: 0 },
      });
      return NextResponse.json({ ok: true, archived: true });
    }

    await prisma.$transaction([
      prisma.stockMovement.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
