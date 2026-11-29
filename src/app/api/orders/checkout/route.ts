import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { getServerSession } from '@/lib/auth';
import { z } from 'zod';
import crypto from 'crypto';

const CheckoutSchema = z.object({
  idempotencyKey: z.string().min(10),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  customerEmail: z.string().email().optional().default('guest@gadgetvault.ng'),
  deliveryState: z.string().min(2),
  deliveryAddress: z.string().min(5),
  paymentMethod: z.enum([
    'PAYSTACK',
    'MANUAL_TRANSFER',
    'WHATSAPP_PAY_ON_DELIVERY',
  ]),
  transferProofUrl: z.string().min(1).optional(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    const body = await req.json();
    const parsed = CheckoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.paymentMethod === 'MANUAL_TRANSFER' && !data.transferProofUrl) {
      return NextResponse.json(
        { error: 'Please upload your bank transfer receipt before submitting.' },
        { status: 400 }
      );
    }

    const cachedOrder = await redis.get(`order:idem:${data.idempotencyKey}`);
    if (cachedOrder) {
      return NextResponse.json(cachedOrder, { status: 200 });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      include: { items: true },
    });
    if (existingOrder) {
      return NextResponse.json({ order: existingOrder }, { status: 200 });
    }

    const settings = await prisma.siteSetting.findUnique({
      where: { id: 'global' },
    });
    const zones = (settings?.deliveryZonesJson as Record<string, number>) || {};
    const deliveryFeeKobo = zones[data.deliveryState] ?? 500000;

    const result = await prisma.$transaction(
      async (tx) => {
        let subtotalKobo = 0;
        const orderItemsData: {
          productId: string;
          quantity: number;
          priceKobo: number;
        }[] = [];

        const sortedItems = [...data.items].sort((a, b) =>
          a.productId.localeCompare(b.productId)
        );

        for (const item of sortedItems) {
          const lockedRows = await tx.$queryRaw<
            Array<{
              id: string;
              name: string;
              stockCount: number;
              priceKobo: number;
              isActive: boolean;
            }>
          >`
            SELECT id, name, "stockCount", "priceKobo", "isActive"
            FROM "Product"
            WHERE id = ${item.productId}
            FOR UPDATE
          `;

          const product = lockedRows[0];
          if (!product || !product.isActive) {
            throw new Error(`Product unavailable: ${item.productId}`);
          }
          if (product.stockCount < item.quantity) {
            throw new Error(
              `Insufficient stock for ${product.name}. Only ${product.stockCount} left.`
            );
          }

          await tx.product.update({
            where: { id: product.id },
            data: { stockCount: { decrement: item.quantity } },
          });

          subtotalKobo += product.priceKobo * item.quantity;
          orderItemsData.push({
            productId: product.id,
            quantity: item.quantity,
            priceKobo: product.priceKobo,
          });
        }

        const totalAmountKobo = subtotalKobo + deliveryFeeKobo;
        const orderNumber = `GV-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
        const paymentRef = `REF-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;

        const status =
          data.paymentMethod === 'MANUAL_TRANSFER'
            ? 'AWAITING_TRANSFER_VERIFICATION'
            : 'PENDING_PAYMENT';

        const createdOrder = await tx.order.create({
          data: {
            orderNumber,
            idempotencyKey: data.idempotencyKey,
            userId: session?.userId || null,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            deliveryState: data.deliveryState,
            deliveryAddress: data.deliveryAddress,
            deliveryFeeKobo,
            totalAmountKobo,
            paymentMethod: data.paymentMethod,
            paymentRef,
            transferProofUrl: data.transferProofUrl || null,
            status,
            items: {
              create: orderItemsData,
            },
          },
          include: { items: true },
        });

        await tx.stockMovement.createMany({
          data: orderItemsData.map((item) => ({
            sourceRefId: `WEB:${createdOrder.orderNumber}:${item.productId}`,
            productId: item.productId,
            type: 'SALE_WEB',
            qtyDelta: -item.quantity,
            unitValueKobo: item.priceKobo,
            note:
              data.paymentMethod === 'MANUAL_TRANSFER'
                ? `Manual bank transfer order by ${data.customerName} (Receipt attached)`
                : `Web checkout by ${data.customerName}`,
          })),
          skipDuplicates: true,
        });

        return createdOrder;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    let paymentUrl: string | null = null;

    if (data.paymentMethod === 'PAYSTACK') {
      const paystackRes = await fetch(
        'https://api.paystack.co/transaction/initialize',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: data.customerEmail,
            amount: result.totalAmountKobo,
            reference: result.paymentRef,
            callback_url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://favvy-gadget-hub.vercel.app'}/dashboard/orders/${result.id}`,
            metadata: {
              orderId: result.id,
              orderNumber: result.orderNumber,
            },
          }),
        }
      );

      const paystackData = await paystackRes.json();
      if (!paystackData.status) {
        throw new Error('Failed to initialize Paystack transaction');
      }
      paymentUrl = paystackData.data.authorization_url;
    }

    const responsePayload = { order: result, paymentUrl };
    await redis.set(`order:idem:${data.idempotencyKey}`, responsePayload, {
      ex: 86400,
    });

    return NextResponse.json(responsePayload, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
