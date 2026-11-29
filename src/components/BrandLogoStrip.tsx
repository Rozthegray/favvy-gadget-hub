'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const BRANDS = [
  { name: 'Apple', style: 'font-jakarta font-extrabold tracking-tight', href: '/shop?brand=Apple&category=Phones' },
  { name: 'SAMSUNG', style: 'font-jakarta font-extrabold tracking-[0.16em] text-base sm:text-lg', href: '/shop?brand=Samsung' },
  { name: 'G Pixel', style: 'font-jakarta font-bold tracking-tight', href: '/shop?brand=Google' },
  { name: 'Infinix', style: 'font-jakarta font-extrabold tracking-tight', href: '/shop?brand=Infinix' },
  { name: 'OnePlus', style: 'font-jakarta font-bold tracking-tight', href: '/shop?brand=OnePlus' },
  { name: 'HUAWEI', style: 'font-jakarta font-extrabold tracking-[0.14em] text-base sm:text-lg', href: '/shop?brand=Huawei' },
  { name: 'iQOO', style: 'font-jakarta font-extrabold tracking-[0.08em]', href: '/shop?brand=iQOO' },
  { name: 'PlayStation', style: 'font-jakarta font-extrabold tracking-tight', href: '/shop?category=Gaming%20(PS5)' },
  { name: 'JBL', style: 'font-jakarta font-black tracking-wider', href: '/shop?category=Speakers' },
];

export function BrandLogoStrip() {
  const trackRef = useRef<HTMLDivElement>(null);

  const slide = (dir: number) => {
    trackRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4 py-2">
      <div className="flex items-center justify-between">
        <h2 className="font-jakarta text-xl sm:text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
          Shop by Brand
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Scroll brands left"
            onClick={() => slide(-1)}
            className="w-8 h-8 rounded-full border border-neutral-200 hover:border-black flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll brands right"
            onClick={() => slide(1)}
            className="w-8 h-8 rounded-full border border-neutral-200 hover:border-black flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex items-center gap-10 sm:gap-14 overflow-x-auto py-4 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BRANDS.map((b) => (
          <Link
            key={b.name}
            href={b.href}
            className={`snap-start shrink-0 text-xl sm:text-2xl text-[#0A0A0A]/80 hover:text-[#C69214] transition ${b.style}`}
          >
            {b.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
