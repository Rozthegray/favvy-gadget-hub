import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatNaira } from '@/lib/format';
import { AdminOrdersClient } from '@/components/AdminOrdersClient';
import { WalkInSwapModal } from '@/components/WalkInSwapModal';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const [orders, products] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: { select: { name: true } } } },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        color: true,
        priceKobo: true,
        stockCount: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const paidRevenueKobo = orders
    .filter((o) =>
      ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status)
    )
    .reduce((sum, o) => sum + o.totalAmountKobo, 0);

  const pendingTransfers = orders.filter(
    (o) => o.status === 'AWAITING_TRANSFER_VERIFICATION'
  ).length;

  const serialized = orders.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#F5C518]">
              Admin Command Center
            </p>
            <h1 className="text-3xl font-extrabold mt-1">
              Orders &amp; Dispatch
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <WalkInSwapModal products={products} />
            <Link
              href="/admin/inventory/restock"
              className="rounded-xl bg-[#F5C518] text-black font-extrabold text-xs px-4 py-2.5"
            >
              + Quick Restock
            </Link>
            <Link
              href="/admin/reconcile"
              className="rounded-xl border border-[#F5C518]/50 text-[#F5C518] font-bold text-xs px-4 py-2.5"
            >
              Notebook Sync
            </Link>
            <Link
              href="/admin/inventory/add"
              className="rounded-xl border border-zinc-700 text-zinc-200 font-semibold text-xs px-4 py-2.5"
            >
              + AI Snap-to-List
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-zinc-700 text-zinc-200 font-semibold text-xs px-4 py-2.5"
            >
              View Storefront
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <p className="text-xs text-zinc-400 uppercase font-semibold">
              Confirmed Revenue
            </p>
            <p className="text-2xl font-extrabold text-[#F5C518] mt-1">
              {formatNaira(paidRevenueKobo)}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <p className="text-xs text-zinc-400 uppercase font-semibold">
              Total Orders
            </p>
            <p className="text-2xl font-extrabold text-white mt-1">
              {orders.length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <p className="text-xs text-zinc-400 uppercase font-semibold">
              Pending Transfers
            </p>
            <p className="text-2xl font-extrabold text-white mt-1">
              {pendingTransfers}
            </p>
          </div>
        </div>

        <AdminOrdersClient initialOrders={serialized} />
      </div>
    </div>
  );
}
