import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatNaira } from '@/lib/format';
import { PrintReceiptButton } from '@/components/PrintReceiptButton';

export const dynamic = 'force-dynamic';

export default async function SingleReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: true } } },
  });

  if (!order) notFound();

  const subtotalKobo = order.totalAmountKobo - order.deliveryFeeKobo;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/account/receipts" className="text-xs font-bold text-neutral-600 hover:text-black">
          ← All Receipts
        </Link>
        <PrintReceiptButton />
      </div>

      <div className="rounded-3xl bg-white border border-neutral-200 p-8 space-y-6">
        <div className="flex items-start justify-between border-b border-neutral-100 pb-5">
          <div>
            <h2 className="text-xl font-extrabold">TechNova Official Receipt</h2>
            <p className="text-xs text-neutral-500 mt-0.5">Order {order.orderNumber}</p>
          </div>
          <span className="rounded-full bg-black text-[#F5C518] text-[10px] font-bold px-3 py-1">
            {order.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-neutral-400 font-semibold">Billed To</p>
            <p className="font-bold mt-0.5">{order.customerName}</p>
            <p className="text-neutral-600">{order.customerPhone}</p>
            <p className="text-neutral-600">{order.deliveryAddress}, {order.deliveryState}</p>
          </div>
          <div className="text-right">
            <p className="text-neutral-400 font-semibold">Date &amp; Payment</p>
            <p className="font-bold mt-0.5">
              {new Date(order.createdAt).toLocaleDateString('en-NG', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <p className="text-neutral-600">{order.paymentMethod.replace(/_/g, ' ')}</p>
            {order.paymentRef && <p className="font-mono text-[11px] text-neutral-500">{order.paymentRef}</p>}
          </div>
        </div>

        <div className="divide-y divide-neutral-100 border-y border-neutral-100">
          {order.items.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold">{item.product.name}</p>
                <p className="text-neutral-500">Qty: {item.quantity}</p>
              </div>
              <p className="font-extrabold">{formatNaira(item.priceKobo * item.quantity)}</p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-neutral-500">
            <span>Subtotal</span>
            <span>{formatNaira(subtotalKobo)}</span>
          </div>
          <div className="flex justify-between text-neutral-500">
            <span>Delivery ({order.deliveryState})</span>
            <span>{formatNaira(order.deliveryFeeKobo)}</span>
          </div>
          <div className="flex justify-between text-base font-extrabold pt-2 border-t border-neutral-100">
            <span>Total</span>
            <span>{formatNaira(order.totalAmountKobo)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
