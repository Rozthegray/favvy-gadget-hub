import { prisma } from '@/lib/prisma';
import { MovementType } from '@prisma/client';
import crypto from 'crypto';

interface LedgerInput {
  sourceRefId: string;
  productId: string;
  type: MovementType;
  qtyDelta: number;
  unitValueKobo: number;
  cashDiffKobo?: number;
  swapGroupId?: string;
  batchId?: string;
  note?: string;
}

export async function recordStockMovement(input: LedgerInput) {
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.stockMovement.findUnique({
        where: { sourceRefId: input.sourceRefId },
      });
      if (existing) {
        return { movement: existing, deduplicated: true };
      }

      const rows = await tx.$queryRaw<Array<{ id: string; stockCount: number }>>`
        SELECT id, "stockCount" FROM "Product" WHERE id = ${input.productId} FOR UPDATE
      `;
      const product = rows[0];
      if (!product) throw new Error('Product not found');

      if (input.qtyDelta < 0 && product.stockCount + input.qtyDelta < 0) {
        throw new Error(`Insufficient stock (current: ${product.stockCount})`);
      }

      const movement = await tx.stockMovement.create({
        data: {
          sourceRefId: input.sourceRefId,
          productId: input.productId,
          type: input.type,
          qtyDelta: input.qtyDelta,
          unitValueKobo: input.unitValueKobo,
          cashDiffKobo: input.cashDiffKobo,
          swapGroupId: input.swapGroupId,
          batchId: input.batchId,
          note: input.note,
        },
      });

      await tx.product.update({
        where: { id: input.productId },
        data: { stockCount: { increment: input.qtyDelta } },
      });

      return { movement, deduplicated: false };
    },
    { maxWait: 10000, timeout: 20000 }
  );
}

export async function recordSwapDeal(params: {
  givenProductId: string;
  givenValueKobo: number;
  acquiredProductId: string;
  acquiredValueKobo: number;
  cashDiffKobo: number;
  note?: string;
}) {
  const swapGroupId = `SWAP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  return prisma.$transaction(
    async (tx) => {
      const ids = [params.givenProductId, params.acquiredProductId].sort();
      for (const id of ids) {
        await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${id} FOR UPDATE`;
      }

      const given = await tx.product.findUnique({
        where: { id: params.givenProductId },
      });
      if (!given || given.stockCount < 1) {
        throw new Error('Outgoing swap device is out of stock');
      }

      await tx.stockMovement.create({
        data: {
          sourceRefId: `${swapGroupId}:GIVEN`,
          productId: params.givenProductId,
          type: 'SWAP_GIVEN',
          qtyDelta: -1,
          unitValueKobo: params.givenValueKobo,
          cashDiffKobo: params.cashDiffKobo,
          swapGroupId,
          note: params.note,
        },
      });
      await tx.product.update({
        where: { id: params.givenProductId },
        data: { stockCount: { decrement: 1 } },
      });

      await tx.stockMovement.create({
        data: {
          sourceRefId: `${swapGroupId}:ACQUIRED`,
          productId: params.acquiredProductId,
          type: 'SWAP_ACQUIRED',
          qtyDelta: 1,
          unitValueKobo: params.acquiredValueKobo,
          cashDiffKobo: params.cashDiffKobo,
          swapGroupId,
          note: params.note,
        },
      });
      await tx.product.update({
        where: { id: params.acquiredProductId },
        data: { stockCount: { increment: 1 } },
      });

      return { swapGroupId };
    },
    { maxWait: 10000, timeout: 20000 }
  );
}
