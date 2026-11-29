import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatNaira } from '@/lib/format';
import {
  ArrowRight,
  PackagePlus,
  Camera,
  FileSpreadsheet,
  Boxes,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const [orders, activeProducts, customerCount] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { items: { include: { product: { select: { name: true } } } } },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        color: true,
        storage: true,
        priceKobo: true,
        stockCount: true,
      },
      orderBy: { stockCount: 'asc' },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
  ]);

  const confirmedRevenueKobo = orders
    .filter((o) =>
      ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status)
    )
    .reduce((sum, o) => sum + o.totalAmountKobo, 0);

  const pendingTransfers = orders.filter(
    (o) => o.status === 'AWAITING_TRANSFER_VERIFICATION'
  ).length;

  const totalUnits = activeProducts.reduce((sum, p) => sum + p.stockCount, 0);
  const totalStockValueKobo = activeProducts.reduce(
    (sum, p) => sum + p.stockCount * p.priceKobo,
    0
  );
  const lowStockProducts = activeProducts
    .filter((p) => p.stockCount <= 2)
    .slice(0, 6);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-900 pb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C518]">
            Business Command Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Dashboard Overview
          </h1>
        </div>
        <Link
          href="/admin/inventory/restock"
          className="rounded-full bg-[#F5C518] hover:bg-[#e5b611] text-black font-extrabold text-xs px-5 py-2.5 transition"
        >
          + Quick Restock
        </Link>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Confirmed Revenue</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#F5C518] mt-1">
            {formatNaira(confirmedRevenueKobo)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {orders.length} total orders
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Inventory Valuation</p>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
            {formatNaira(totalStockValueKobo)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {totalUnits.toLocaleString()} units across {activeProducts.length} SKUs
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Pending Transfers</p>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-400 mt-1">
            {pendingTransfers}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Awaiting verification
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Customers</p>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
            {customerCount}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">Registered accounts</p>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Manage Inventory',
            sub: 'Edit stock, Face ID, BH%',
            href: '/admin/inventory',
            icon: Boxes,
          },
          {
            label: 'Quick Restock',
            sub: 'Auto-fetch & add colors',
            href: '/admin/inventory/restock',
            icon: PackagePlus,
          },
          {
            label: 'AI Snap-to-List',
            sub: 'List from live photo',
            href: '/admin/inventory/add',
            icon: Camera,
          },
          {
            label: 'Notebook Sync',
            sub: 'Weekly batch reconcile',
            href: '/admin/reconcile',
            icon: FileSpreadsheet,
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-2xl bg-zinc-950 border border-zinc-900 hover:border-[#F5C518]/60 p-4 space-y-2 transition group"
          >
            <card.icon className="w-5 h-5 text-[#F5C518]" />
            <div>
              <p className="text-xs font-extrabold text-white group-hover:text-[#F5C518] transition">
                {card.label}
              </p>
              <p className="text-[11px] text-zinc-500">{card.sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Orders + Low Stock Watch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-zinc-950 border border-zinc-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-[#F5C518] inline-flex items-center gap-1"
            >
              All Orders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6">No orders placed yet.</p>
          ) : (
            <div className="divide-y divide-zinc-900">
              {orders.slice(0, 6).map((o) => (
                <div
                  key={o.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-bold text-[#F5C518]">
                      {o.orderNumber}
                    </p>
                    <p className="text-xs text-zinc-300">
                      {o.customerName} • {o.deliveryState}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-extrabold">
                      {formatNaira(o.totalAmountKobo)}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {o.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-zinc-950 border border-zinc-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Low Stock Watch</h2>
            <Link
              href="/admin/inventory"
              className="text-xs font-bold text-[#F5C518]"
            >
              Manage →
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6">All SKUs well stocked.</p>
          ) : (
            <div className="divide-y divide-zinc-900">
              {lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-200 truncate">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {[p.storage, p.color].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold px-2.5 py-0.5">
                    {p.stockCount} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
