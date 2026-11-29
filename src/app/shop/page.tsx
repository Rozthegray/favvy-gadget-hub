import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/Navbar';
import { ProductCard } from '@/components/ProductCard';
import { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

const FILTER_TABS = [
  { label: 'All Devices', href: '/shop', brand: undefined, category: undefined },
  { label: 'iPhones', href: '/shop?brand=Apple&category=Phones', brand: 'Apple', category: 'Phones' },
  { label: 'Samsung', href: '/shop?brand=Samsung', brand: 'Samsung', category: undefined },
  { label: 'Infinix', href: '/shop?brand=Infinix', brand: 'Infinix', category: undefined },
  { label: 'OnePlus', href: '/shop?brand=OnePlus', brand: 'OnePlus', category: undefined },
  { label: 'Google Pixel', href: '/shop?brand=Google', brand: 'Google', category: undefined },
  { label: 'Huawei', href: '/shop?brand=Huawei', brand: 'Huawei', category: undefined },
  { label: 'Vivo iQOO', href: '/shop?brand=iQOO', brand: 'iQOO', category: undefined },
  { label: 'PlayStation & Consoles', href: '/shop?category=Gaming%20(PS5)', brand: undefined, category: 'Gaming (PS5)' },
  { label: 'Watches', href: '/shop?category=Apple%20Watches', brand: undefined, category: 'Apple Watches' },
  { label: 'iPads & Tablets', href: '/shop?category=iPads%20%26%20Tablets', brand: undefined, category: 'iPads & Tablets' },
  { label: 'MacBooks & Laptops', href: '/shop?category=Laptops%20%26%20MacBooks', brand: undefined, category: 'Laptops & MacBooks' },
  { label: 'Speakers', href: '/shop?category=Speakers', brand: undefined, category: 'Speakers' },
  { label: 'Audio & AirPods', href: '/shop?category=Headsets%20%26%20Audio', brand: undefined, category: 'Headsets & Audio' },
];

export default async function ShopCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; category?: string; q?: string }>;
}) {
  const { brand, category, q } = await searchParams;

  const where: Prisma.ProductWhereInput = { isActive: true };

  if (brand) {
    where.brand = { equals: brand, mode: 'insensitive' };
  }
  if (category) {
    where.category = { equals: category, mode: 'insensitive' };
  }
  if (q && q.trim()) {
    where.OR = [
      { name: { contains: q.trim(), mode: 'insensitive' } },
      { brand: { contains: q.trim(), mode: 'insensitive' } },
      { category: { contains: q.trim(), mode: 'insensitive' } },
    ];
  }

  const [products, dbBrands] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { priceKobo: 'desc' }],
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { brand: true },
      distinct: ['brand'],
    }),
  ]);

  const knownBrands = new Set(FILTER_TABS.map((t) => t.brand?.toLowerCase()).filter(Boolean));
  const extraBrandTabs = dbBrands
    .map((b) => b.brand.trim())
    .filter((b) => b && !knownBrands.has(b.toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
    .map((b) => ({
      label: b,
      href: `/shop?brand=${encodeURIComponent(b)}`,
      brand: b,
      category: undefined,
    }));

  const allFilterTabs = [...FILTER_TABS, ...extraBrandTabs];

  const heading =
    brand && category === 'Phones'
      ? `${brand} ${brand === 'Apple' ? 'iPhones' : 'Phones'}`
      : brand
      ? `${brand === 'iQOO' ? 'Vivo iQOO' : brand} Devices`
      : category
      ? category
      : q
      ? `Search: "${q}"`
      : 'All Devices';

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <Navbar />

      <main className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {heading}
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                {products.length} verified device{products.length === 1 ? '' : 's'} available
              </p>
            </div>
            <Link
              href="/"
              className="text-xs font-bold text-[#0D0E11] hover:text-[#A67C1E]"
            >
              ← Back to Home
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {allFilterTabs.map((tab) => {
              const isActive =
                (tab.brand || '') === (brand || '') &&
                (tab.category || '') === (category || '');
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                    isActive
                      ? 'bg-black text-[#F5C518]'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm font-semibold text-neutral-600">
              No devices found in this section yet.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-black text-[#F5C518] text-xs font-bold px-5 py-2.5 rounded-full"
            >
              View All Devices
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
