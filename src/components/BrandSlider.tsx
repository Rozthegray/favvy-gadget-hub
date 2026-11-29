'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BrandShowcase {
  name: string;
  latestModel: string;
  image: string;
  bgClass: string;
  textClass: string;
  query: string;
}

const BRAND_CARDS: BrandShowcase[] = [
  {
    name: 'Apple',
    latestModel: 'iPhone 18 Pro Max',
    image: '/showcase/apple-iphone-18-pro-max.png',
    bgClass: 'bg-gradient-to-b from-[#1C1C1E] to-[#070708]',
    textClass: 'text-[#F5C518]',
    query: 'Apple',
  },
  {
    name: 'Samsung',
    latestModel: 'Galaxy S26 Ultra',
    image: '/showcase/samsung-s26-ultra.png',
    bgClass: 'bg-gradient-to-b from-[#1428A0] to-[#0A134A]',
    textClass: 'text-white',
    query: 'Samsung',
  },
  {
    name: 'PlayStation',
    latestModel: 'PS5 Pro 2TB',
    image: '/showcase/sony-ps5-pro.png',
    bgClass: 'bg-gradient-to-b from-[#003791] to-[#001842]',
    textClass: 'text-white',
    query: 'Sony',
  },
  {
    name: 'Google Pixel',
    latestModel: 'Pixel 11 Pro XL',
    image: '/showcase/google-pixel-11-pro.png',
    bgClass: 'bg-gradient-to-b from-[#1E3A2F] to-[#0C1914]',
    textClass: 'text-[#EBD9A8]',
    query: 'Google',
  },
  {
    name: 'MacBooks',
    latestModel: 'MacBook Pro M6',
    image: '/showcase/macbook-pro-m6.png',
    bgClass: 'bg-gradient-to-b from-[#2B261C] to-[#0D0C0A]',
    textClass: 'text-[#F5C518]',
    query: 'Laptops',
  },
  {
    name: 'Smart Glasses',
    latestModel: 'Ray-Ban Meta',
    image: '/showcase/meta-smart-glasses.png',
    bgClass: 'bg-gradient-to-b from-[#0668E1] to-[#032E66]',
    textClass: 'text-white',
    query: 'Glasses',
  },
  {
    name: 'Headsets & Audio',
    latestModel: 'AirPods & Sony XM',
    image: '/showcase/audio-headset.png',
    bgClass: 'bg-gradient-to-b from-[#3B1D1D] to-[#120707]',
    textClass: 'text-[#F5EED6]',
    query: 'Audio',
  },
];

export function BrandSlider() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: number) => {
    trackRef.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <section id="brands" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-[#0D0E11]">
            Shop by Brand
          </h2>
          <p className="text-xs text-neutral-500">
            Slide through the latest flagship from every top brand.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="w-8 h-8 rounded-full border border-neutral-200 hover:border-black flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-8 h-8 rounded-full border border-neutral-200 hover:border-black flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BRAND_CARDS.map((brand) => (
          <Link
            key={brand.name}
            href="/#popular"
            className="group snap-start shrink-0 w-44 sm:w-52 flex flex-col items-center gap-2.5"
          >
            <div
              className={`w-full h-48 rounded-3xl ${brand.bgClass} p-4 flex flex-col items-center justify-between border border-black/10 group-hover:border-[#D4AF37] shadow-sm group-hover:shadow-xl transition-all duration-300 overflow-hidden`}
            >
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${brand.textClass} opacity-90`}
              >
                {brand.latestModel}
              </span>
              <img
                src={brand.image}
                alt={brand.latestModel}
                className="h-32 w-auto object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.55)] group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <span className="text-sm font-extrabold text-[#0D0E11] group-hover:text-[#B89225] transition">
              {brand.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
