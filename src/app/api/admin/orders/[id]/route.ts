import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const UpdateOrderSchema = z.object({
  status: z.enum([
    'PENDING_PAYMENT',
    'AWAITING_TRANSFER_VERIFICATION',
    'PAID',
    'PROCESSING',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'DISPUTED',
    'REFUNDED',
  ]),
  trackingNote: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { status, trackingNote } = parsed.data;

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!existing) {
        throw new Error('Order not found');
      }

      if (status === 'CANCELLED' && existing.status !== 'CANCELLED') {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockCount: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: {
          status,
          ...(trackingNote !== undefined ? { trackingNote } : {}),
        },
        include: { items: { include: { product: true } } },
      });
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to update order';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
