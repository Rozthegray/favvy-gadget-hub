'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { ProductCard, ProductCardProps } from '@/components/ProductCard';
import { useCartStore } from '@/store/cart';
import { formatCondition, formatNaira } from '@/lib/format';
import {
  ArrowLeft,
  ShoppingBag,
  Check,
  Plus,
  ShieldCheck,
  Truck,
  ScanFace,
  Sparkles,
} from 'lucide-react';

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
  simType: string | null;
  faceIdTrueTone: boolean;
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
  const [addOns, setAddOns] = useState<ProductCardProps[]>([]);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [activeVariant, setActiveVariant] = useState<ColorOption | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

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
        setAddOns(d.recommendedAddOns || []);
        setSelectedAddOnIds([]);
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

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const displayImage = activeVariant?.image || product?.images[0] || '';
  const displayPrice = activeVariant?.priceKobo ?? product?.priceKobo ?? 0;
  const displayStock = activeVariant?.stockCount ?? product?.stockCount ?? 0;
  const displayName = activeVariant?.name || product?.name || '';
  const displayColor = activeVariant?.colorName || product?.color || '';
  const displayStorage = activeVariant?.storage || product?.storage || 'Std';
  const displayBattery = activeVariant?.batteryHealth ?? product?.batteryHealth;

  const selectedAddOns = addOns.filter((a) => selectedAddOnIds.includes(a.id));
  const addOnsTotalKobo = selectedAddOns.reduce((sum, a) => sum + a.priceKobo, 0);
  const bundleTotalKobo = displayPrice * qty + addOnsTotalKobo;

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

    // Also add any checked relative add-ons
    for (const addon of selectedAddOns) {
      addItem({
        productId: addon.id,
        slug: addon.slug,
        name: addon.name,
        priceKobo: addon.priceKobo,
        image: addon.images[0] || '',
        condition: addon.condition,
        storage: addon.storage,
        maxStock: addon.stockCount,
      });
    }

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const specRows: Array<{ label: string; value: string }> = product
    ? [
        { label: 'Brand', value: product.brand },
        { label: 'Category', value: product.category },
        {
          label: 'Condition',
          value: formatCondition(activeVariant?.condition || product.condition),
        },
        { label: 'Storage', value: displayStorage },
        ...(displayColor ? [{ label: 'Finish / Color', value: displayColor }] : []),
        ...(displayBattery
          ? [{ label: 'Battery Health', value: `${displayBattery}%` }]
          : []),
        ...(product.category === 'Phones' || product.category === 'iPads & Tablets'
          ? [
              {
                label: 'Face ID / True Tone',
                value: product.faceIdTrueTone ? 'Verified Active ✓' : 'No Face ID',
              },
            ]
          : []),
        ...(product.simType ? [{ label: 'SIM / Network', value: product.simType }] : []),
        ...Object.entries(product.specs || {}).map(([k, v]) => ({
          label: k,
          value: String(v),
        })),
      ]
    : [];

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-14">
        <div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#0A0A0A] mb-6"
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
              {/* Left: Transparent Product Stage */}
              <div className="md:col-span-6 bg-white p-6 flex items-center justify-center min-h-[320px] sm:min-h-[400px]">
                <img
                  key={displayImage}
                  src={displayImage}
                  alt={displayName}
                  className="max-h-80 sm:max-h-96 object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.14)] transition-all duration-300"
                />
              </div>

              {/* Right: Core Info, Color Swatches, Relative Add-Ons & CTA */}
              <div className="md:col-span-6 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-full bg-[#0A0A0A] text-[#F5C71A] text-[10px] font-bold px-3 py-1">
                    {formatCondition(activeVariant?.condition || product.condition)}
                  </span>
                  {product.category === 'Phones' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 text-[#0A0A0A] text-[10px] font-bold px-3 py-1">
                      <ScanFace className="w-3 h-3 text-[#C69214]" />
                      {product.faceIdTrueTone ? 'Face ID Verified' : 'No Face ID'}
                    </span>
                  )}
                </div>

                <div>
                  <h1 className="font-jakarta text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A0A0A]">
                    {displayName}
                  </h1>
                  <p className="text-xs text-neutral-500 mt-1">
                    {[displayStorage, displayColor].filter(Boolean).join(' • ')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#C69214]">
                  <span>★★★★★</span>
                  <span className="text-neutral-500">
                    4.9 •{' '}
                    {displayStock > 0
                      ? `${displayStock} in stock`
                      : 'Out of stock'}
                  </span>
                </div>

                <p className="font-jakarta text-2xl sm:text-3xl font-extrabold text-[#0A0A0A]">
                  {formatNaira(displayPrice)}
                </p>

                {/* Quick 4-Spec Summary */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="rounded-xl bg-neutral-50 p-2.5 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {displayStorage}
                    </p>
                    <p className="text-[10px] text-neutral-500">Storage</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2.5 text-center">
                    <p className="text-xs font-extrabold">
                      {displayBattery ? `${displayBattery}%` : '100%'}
                    </p>
                    <p className="text-[10px] text-neutral-500">Battery</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2.5 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {product.brand}
                    </p>
                    <p className="text-[10px] text-neutral-500">Brand</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-2.5 text-center">
                    <p className="text-xs font-extrabold truncate">
                      {product.specs?.Chip?.split(' ')[0] || '5G'}
                    </p>
                    <p className="text-[10px] text-neutral-500">Chip</p>
                  </div>
                </div>

                {/* Color Picker */}
                {colorOptions.length > 0 && (
                  <div>
                    <p className="text-xs font-bold mb-2">
                      Color:{' '}
                      <span className="text-neutral-600">{displayColor}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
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
                                ? 'border-[#0A0A0A] bg-[#0A0A0A] text-[#F5C71A]'
                                : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#0A0A0A]'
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

                {/* Relative Add-Ons: Smart Watch / Earbuds / Controllers */}
                {addOns.length > 0 && (
                  <div className="rounded-2xl border border-neutral-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-[#0A0A0A] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C69214]" />
                        Pair With Relative Add-Ons
                      </p>
                      <span className="text-[11px] text-neutral-500">
                        {selectedAddOns.length > 0
                          ? `${selectedAddOns.length} selected`
                          : 'Optional'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {addOns.map((addon) => {
                        const checked = selectedAddOnIds.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            onClick={() => toggleAddOn(addon.id)}
                            className={`w-full flex items-center justify-between gap-3 rounded-xl p-2.5 border text-left transition cursor-pointer ${
                              checked
                                ? 'border-[#0A0A0A] bg-neutral-50'
                                : 'border-neutral-100 hover:border-neutral-300 bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={addon.images[0] || ''}
                                alt={addon.name}
                                className="w-11 h-11 object-contain shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#0A0A0A] truncate">
                                  {addon.name}
                                </p>
                                <p className="text-[11px] font-extrabold text-[#C69214]">
                                  +{formatNaira(addon.priceKobo)}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                                checked
                                  ? 'bg-[#0A0A0A] text-[#F5C71A]'
                                  : 'bg-neutral-100 text-neutral-500'
                              }`}
                            >
                              {checked ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity & Add to Cart Row */}
                <div className="flex items-center gap-3 pt-1">
                  <div className="flex items-center justify-between border border-neutral-300 rounded-full px-3 py-2.5 text-xs font-bold w-26 shrink-0">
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
                    className="flex-1 py-3 px-5 rounded-full gold-pill-btn disabled:opacity-40 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {addedFeedback
                      ? 'Added to Cart ✓'
                      : displayStock <= 0
                      ? 'Sold Out'
                      : selectedAddOns.length > 0
                      ? `Add Bundle • ${formatNaira(bundleTotalKobo)}`
                      : 'Add to Cart'}
                  </button>

                  <Link
                    href="/checkout"
                    className="py-3 px-4 rounded-full bg-[#0A0A0A] text-white text-xs font-bold hover:bg-neutral-800 transition shrink-0"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Product Description & Full Specifications */}
        {product && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 border-t border-neutral-100">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-jakarta text-xl font-extrabold tracking-tight">
                Product Description
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {product.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3.5">
                  <ShieldCheck className="w-4 h-4 text-[#C69214] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">Verified Hardware</p>
                    <p className="text-[11px] text-neutral-500">
                      Tested for original display, battery &amp; network unlock.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3.5">
                  <Truck className="w-4 h-4 text-[#C69214] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">Same-Day Lagos Dispatch</p>
                    <p className="text-[11px] text-neutral-500">
                      Walk-in pickup in Ikeja/Lekki or insured delivery.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-jakarta text-xl font-extrabold tracking-tight">
                Technical Specifications
              </h2>
              <div className="divide-y divide-neutral-100 border-y border-neutral-100">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="py-2.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <span className="text-neutral-500 font-medium">
                      {row.label}
                    </span>
                    <span className="font-bold text-[#0A0A0A] text-right">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Similar Products Section */}
        {similarProducts.length > 0 && (
          <section className="space-y-6 pt-8 border-t border-neutral-100">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-jakarta text-xl sm:text-2xl font-extrabold tracking-tight">
                  Similar Products
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  More verified {product?.brand || ''} &amp;{' '}
                  {product?.category || ''} devices you may like
                </p>
              </div>
              <Link
                href={
                  product
                    ? `/shop?brand=${encodeURIComponent(product.brand)}`
                    : '/shop'
                }
                className="text-xs font-bold text-[#0A0A0A] hover:text-[#C69214]"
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
