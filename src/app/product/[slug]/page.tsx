'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { ProductCard, ProductCardProps } from '@/components/ProductCard';
import { useCartStore } from '@/store/cart';
import { formatCondition, formatNaira } from '@/lib/format';
import { ArrowLeft, ShoppingBag } from 'lucide-react';

interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  description: string;
  priceKobo: number;
  stockCount: number;
  batteryHealth: number | null;
  storage: string | null;
  color: string | null;
  images: string[];
  specs: Record<string, string> | null;
}

interface ColorOption {
  productId: string;
  slug: string;
  name: string;
  colorName: string;
  colorHex: string;
  image: string;
  priceKobo: number;
  stockCount: number;
  storage: string | null;
  condition: string;
  batteryHealth: number | null;
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [colorOptions, setColorOptions] = useState<ColorOption[]>([]);
  const [similarProducts, setSimilarProducts] = useState<ProductCardProps[]>([]);
  const [activeVariant, setActiveVariant] = useState<ColorOption | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${params.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.product) return;
        setProduct(d.product);
        const options: ColorOption[] = d.colorOptions || [];
        setColorOptions(options);
        setSimilarProducts(d.similarProducts || []);
        const current =
          options.find((o) => o.slug === d.product.slug) || options[0] || null;
        setActiveVariant(current);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  const handleSelectColor = (variant: ColorOption) => {
    setActiveVariant(variant);
    setQty(1);
    window.history.replaceState(null, '', `/product/${variant.slug}`);
  };

  const displayImage = activeVariant?.image || product?.images[0] || '';
  const displayPrice = activeVariant?.priceKobo ?? product?.priceKobo ?? 0;
  const displayStock = activeVariant?.stockCount ?? product?.stockCount ?? 0;
  const displayName = activeVariant?.name || product?.name || '';
  const displayColor = activeVariant?.colorName || product?.color || '';
  const displayStorage = activeVariant?.storage || product?.storage || 'Std';
  const displayBattery = activeVariant?.batteryHealth ?? product?.batteryHealth;

  const handleAdd = () => {
    if (!product || displayStock <= 0) return;
    const targetId = activeVariant?.productId || product.id;
    const targetSlug = activeVariant?.slug || product.slug;

    for (let i = 0; i < qty; i += 1) {
      addItem({
        productId: targetId,
        slug: targetSlug,
        name: displayName,
        priceKobo: displayPrice,
        image: displayImage,
        condition: activeVariant?.condition || product.condition,
        storage: displayStorage,
        maxStock: displayStock,
      });
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-16">
        <div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#0D0E11] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Catalog
          </Link>

          {loading ? (
            <p className="text-sm text-neutral-500">Loading device...</p>
          ) : !product ? (
            <p className="text-sm text-neutral-500">Product not found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
              <div className="md:col-span-6 bg-white p-6 flex items-center justify-center min-h-[340px]">
                <img
                  key={displayImage}
                  src={displayImage}
                  alt={displayName}
                  className="max-h-80 object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.14)] transition-all duration-300"
                />
              </div>

              <div className="md:col-span-6 space-y-4">
                <span className="inline-block rounded-full bg-black text-[#F5EED6] text-[10px] font-bold px-3 py-1">
                  {formatCondition(activeVariant?.condition || product.condition)}
                </span>

                <div>
                  <h1 className="text-2xl font-extrabold text-[#0D0E11]">
                    {displayName}
                  </h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {[displayStorage, displayColor].filter(Boolean).join(' • ')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#D4AF37]">
                  <span>★★★★★</span>
                  <span className="text-neutral-500">
                    4.9 •{' '}
                    {displayStock > 0
                      ? `${displayStock} in stock`
                      : 'Out of stock'}
                  </span>
                </div>

                <p className="text-2xl font-extrabold text-[#0D0E11]">
                  {formatNaira(displayPrice)}
                </p>

                <p className="text-xs text-neutral-600 leading-relaxed">
                  {product.description}
                </p>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  <div className="rounded-xl bg-neutral-50 p-2 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {displayStorage}
                    </p>
                    <p className="text-[10px] text-neutral-500">Storage</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2 text-center">
                    <p className="text-xs font-extrabold">
                      {displayBattery ? `${displayBattery}%` : '100%'}
                    </p>
                    <p className="text-[10px] text-neutral-500">Battery</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {product.brand}
                    </p>
                    <p className="text-[10px] text-neutral-500">Brand</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {product.specs?.Chip?.split(' ')[0] || '5G'}
                    </p>
                    <p className="text-[10px] text-neutral-500">Chip</p>
                  </div>
                </div>

                {colorOptions.length > 0 && (
                  <div>
                    <p className="text-xs font-bold mb-2">
                      Color:{' '}
                      <span className="text-neutral-600">{displayColor}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {colorOptions.map((opt) => {
                        const isSelected =
                          activeVariant?.productId === opt.productId;
                        const outOfStock = opt.stockCount <= 0;
                        return (
                          <button
                            key={opt.productId}
                            type="button"
                            onClick={() => handleSelectColor(opt)}
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              isSelected
                                ? 'border-black bg-black text-[#F5C518]'
                                : 'border-neutral-300 bg-white text-neutral-800 hover:border-black'
                            } ${outOfStock ? 'opacity-45 line-through' : ''}`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-neutral-300 shrink-0"
                              style={{ backgroundColor: opt.colorHex }}
                            />
                            <span>{opt.colorName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-3">
                  <div className="flex items-center justify-between border border-neutral-300 rounded-full px-3 py-2 text-xs font-bold w-28">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="cursor-pointer"
                    >
                      −
                    </button>
                    <span>{qty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) => Math.min(displayStock || 1, q + 1))
                      }
                      className="cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={displayStock <= 0}
                    onClick={handleAdd}
                    className="flex-1 py-3 px-5 rounded-full gold-pill-btn disabled:opacity-40 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {displayStock > 0 ? 'Add to Cart' : 'Sold Out'}
                  </button>

                  <Link
                    href="/checkout"
                    className="py-3 px-4 rounded-full bg-black text-[#F5EED6] text-xs font-bold hover:bg-neutral-900 transition"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Similar Products Section */}
        {similarProducts.length > 0 && (
          <section className="space-y-6 pt-8 border-t border-neutral-100">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Similar Products
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  More verified {product?.brand || ''} &amp; {product?.category || ''} devices you may like
                </p>
              </div>
              <Link
                href={product ? `/shop?brand=${encodeURIComponent(product.brand)}` : '/shop'}
                className="text-xs font-bold text-[#0D0E11] hover:text-[#A67C1E]"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
              {similarProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
