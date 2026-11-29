'use client';

import Link from 'next/link';
import { ArrowLeftRight, ShoppingBag } from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { formatNaira } from '@/lib/format';

export interface ProductCardProps {
  id: string;
  slug: string;
  name: string;
  brand: string;
  condition: string;
  priceKobo: number;
  stockCount: number;
  batteryHealth: number | null;
  storage: string | null;
  color: string | null;
  faceIdTrueTone: boolean;
  images: string[];
  badgeText?: string;
}

export function ProductCard({ product }: { product: ProductCardProps }) {
  const addItem = useCartStore((s) => s.addItem);

  return (
    <div className="bg-white flex flex-col justify-between group">
      <div>
        <div className="relative aspect-square bg-white flex items-center justify-center overflow-hidden mb-3">
          {product.badgeText && (
            <span className="absolute top-1.5 right-1.5 z-10 bg-[#D4AF37] text-black text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              {product.badgeText}
            </span>
          )}

          <Link
            href={`/product/${product.slug}`}
            className="w-full h-full flex items-center justify-center p-2"
          >
            <img
              src={product.images[0] || ''}
              alt={product.name}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </Link>

          {/* Subtle hover quick-actions — no heavy borders */}
          <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-200">
            <button
              type="button"
              disabled={product.stockCount <= 0}
              onClick={() =>
                addItem({
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  priceKobo: product.priceKobo,
                  image: product.images[0] || '',
                  condition: product.condition,
                  storage: product.storage,
                  maxStock: product.stockCount,
                })
              }
              title="Add to Cart"
              className="w-9 h-9 rounded-full bg-black text-[#F5C518] hover:bg-[#D4AF37] hover:text-black disabled:opacity-40 flex items-center justify-center shadow-md transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
            <Link
              href={`/compare?p1=${product.slug}`}
              title="Compare"
              className="w-9 h-9 rounded-full bg-white text-black hover:bg-black hover:text-white flex items-center justify-center shadow-md transition"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <Link href={`/product/${product.slug}`} className="block space-y-1">
          <h4 className="text-xs sm:text-sm font-semibold text-[#0D0E11] leading-snug line-clamp-2 group-hover:text-[#A67C1E] transition">
            {product.name}
          </h4>
          <p className="text-[11px] text-neutral-400 truncate">
            {[product.storage, product.color].filter(Boolean).join(' • ') ||
              product.brand}
          </p>
          <p className="text-sm font-extrabold text-[#0D0E11] pt-0.5">
            {formatNaira(product.priceKobo)}
          </p>
        </Link>
      </div>
    </div>
  );
}
