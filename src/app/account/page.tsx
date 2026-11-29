import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import { formatNaira } from '@/lib/format';
import { ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AccountOverviewPage() {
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
        include: { items: { include: { product: { select: { name: true } } } } },
      })
    : [];

  const totalSpentKobo = orders
    .filter((o) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED')
    .reduce((sum, o) => sum + o.totalAmountKobo, 0);

  const activeCount = orders.filter((o) =>
    ['PENDING_PAYMENT', 'AWAITING_TRANSFER_VERIFICATION', 'PAID', 'PROCESSING', 'OUT_FOR_DELIVERY'].includes(o.status)
  ).length;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-neutral-50 p-5">
          <p className="text-xs text-neutral-500">Total Purchase History</p>
          <p className="text-2xl font-extrabold text-[#0D0E11] mt-1">
            {formatNaira(totalSpentKobo)}
          </p>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-5">
          <p className="text-xs text-neutral-500">Total Orders</p>
          <p className="text-2xl font-extrabold text-[#0D0E11] mt-1">{orders.length}</p>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-5">
          <p className="text-xs text-neutral-500">Active Deliveries</p>
          <p className="text-2xl font-extrabold text-[#A67C1E] mt-1">{activeCount}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Recent Purchases</h2>
          <Link href="/account/orders" className="text-xs font-bold hover:text-[#A67C1E] inline-flex items-center gap-1">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-neutral-500">You haven&apos;t placed any orders yet.</p>
            <Link
              href="/shop"
              className="inline-block bg-black text-[#F5C518] text-xs font-bold px-5 py-2.5 rounded-full"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold">{o.orderNumber}</p>
                  <p className="text-xs text-neutral-500">
                    {o.items.map((i) => `${i.quantity}× ${i.product.name}`).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-extrabold">{formatNaira(o.totalAmountKobo)}</p>
                    <p className="text-[11px] text-neutral-500">{o.status.replace(/_/g, ' ')}</p>
                  </div>
                  <Link
                    href={`/account/receipts/${o.id}`}
                    className="rounded-full bg-neutral-100 hover:bg-black hover:text-[#F5C518] text-xs font-bold px-3.5 py-2 transition"
                  >
                    Receipt
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
