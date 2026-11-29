import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import { formatNaira } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AccountOrdersPage() {
  const session = await getServerSession();
  const user = session
    ? await prisma.user.findUnique({ where: { id: session.userId } })
    : null;

  const orders = user
    ? await prisma.order.findMany({
        where: {
          OR: [
            { userId: user.id },
            ...(user.phone ? [{ customerPhone: user.phone }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { product: { select: { name: true, slug: true } } } } },
      })
    : [];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold">Orders &amp; Purchase History</h2>

      {orders.length === 0 ? (
        <p className="text-sm text-neutral-500">No orders found for your account.</p>
      ) : (
        <div className="divide-y divide-neutral-100">
          {orders.map((o) => (
            <div key={o.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-extrabold">{o.orderNumber}</span>
                  <span className="rounded-full bg-black text-[#F5C518] text-[10px] font-bold px-2.5 py-0.5">
                    {o.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-neutral-600">
                  {o.items.map((i) => `${i.quantity}× ${i.product.name}`).join(', ')}
                </p>
                <p className="text-[11px] text-neutral-400">
                  {new Date(o.createdAt).toLocaleDateString('en-NG', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  • {o.deliveryState}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-sm font-extrabold">{formatNaira(o.totalAmountKobo)}</span>
                <Link
                  href={`/dashboard/orders/${o.id}`}
                  className="rounded-full border border-neutral-300 hover:border-black text-xs font-bold px-3.5 py-2 transition"
                >
                  Track
                </Link>
                <Link
                  href={`/account/receipts/${o.id}`}
                  className="rounded-full bg-black text-[#F5C518] text-xs font-bold px-3.5 py-2"
                >
                  Receipt
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
