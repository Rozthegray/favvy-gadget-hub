import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/Navbar';
import { CompareClient } from '@/components/CompareClient';

export const dynamic = 'force-dynamic';

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ p1?: string }>;
}) {
  const params = await searchParams;
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });

  const formatted = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    condition: p.condition,
    priceKobo: p.priceKobo,
    batteryHealth: p.batteryHealth,
    storage: p.storage,
    simType: p.simType,
    images: p.images,
    specs:
      p.specs && typeof p.specs === 'object' && !Array.isArray(p.specs)
        ? (p.specs as Record<string, string>)
        : {},
  }));

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#B89225]">
            Side-by-Side Matrix
          </span>
          <h1 className="text-3xl font-extrabold text-zinc-950 mt-1">
            This vs This Comparator
          </h1>
        </div>
        <CompareClient products={formatted} initialSlug1={params.p1} />
      </main>
    </div>
  );
}
