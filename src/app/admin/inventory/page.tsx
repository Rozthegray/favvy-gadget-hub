import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { AdminInventoryClient, InventoryItem } from '@/components/AdminInventoryClient';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  const [products, salesByProduct] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
    }),
    prisma.stockMovement.groupBy({
      by: ['productId'],
      where: {
        type: { in: ['SALE_WEB', 'SALE_PERSON', 'SWAP_GIVEN'] },
      },
      _sum: { qtyDelta: true },
    }),
  ]);

  const soldMap = new Map<string, number>(
    salesByProduct.map((row) => [row.productId, Math.abs(row._sum.qtyDelta || 0)])
  );

  const items: InventoryItem[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    condition: p.condition,
    priceKobo: p.priceKobo,
    stockCount: p.stockCount,
    soldCount: soldMap.get(p.id) || 0,
    batteryHealth: p.batteryHealth,
    storage: p.storage,
    color: p.color,
    simType: p.simType,
    faceIdTrueTone: p.faceIdTrueTone,
    images: p.images,
    isActive: p.isActive,
  }));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C518]">
            Live Stock Control
          </p>
          <h1 className="text-3xl font-extrabold mt-1">Total Inventory Manager</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/inventory/restock"
            className="rounded-full bg-[#F5C518] text-black font-extrabold text-xs px-5 py-2.5"
          >
            + Quick Restock
          </Link>
          <Link
            href="/admin/inventory/add"
            className="rounded-full border border-zinc-700 hover:border-[#F5C518] text-xs font-bold px-5 py-2.5"
          >
            + AI Snap-to-List
          </Link>
        </div>
      </div>

      <AdminInventoryClient initialItems={items} />
    </main>
  );
}
