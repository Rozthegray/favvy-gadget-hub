'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  image: string;
  bgPosition: string;
  bgSize: string;
  imageSide?: 'left' | 'right';
}

const SLIDES: HeroSlide[] = [
  {
    id: 'iphone-18-pro',
    eyebrow: 'NEW FLAGSHIP',
    title: 'iPhone 18 Pro',
    subtitle:
      'Black, Silver, Glacier & Burgundy. Verified stock ready for Lagos dispatch today.',
    cta: 'Shop iPhones',
    href: '/shop?brand=Apple&category=Phones',
    image: '/posters/iphone-18-pro.jpg',
    bgPosition: 'right center',
    bgSize: 'contain',
    imageSide: 'right',
  },
  {
    id: 'ps5-pro',
    eyebrow: 'NEXT-GEN GAMING',
    title: 'PlayStation 5 Pro',
    subtitle:
      'PS5 Pro, PS5 Slim & DualSense wireless pads ready for instant pickup or delivery.',
    cta: 'Shop PlayStation',
    href: '/shop?category=Gaming%20(PS5)',
    image: '/posters/1-removebg-preview.png',
    bgPosition: '0% center',
    bgSize: 'contain',
    imageSide: 'left',
  },
  {
    id: 'samsung-s26',
    eyebrow: 'GALAXY UNPACKED',
    title: 'Galaxy S26 Series',
    subtitle:
      'Ultra, Plus & Base in all four signature finishes. Factory sealed & Grade-A units.',
    cta: 'Shop Samsung',
    href: '/shop?brand=Samsung',
    image: '/posters/samsung-s26.jpg',
    bgPosition: 'center center',
    bgSize: 'cover',
    imageSide: 'right',
  },
  {
    id: 'ipad-pro',
    eyebrow: 'ULTRA RETINA XDR',
    title: 'iPad Pro',
    subtitle:
      'Impossibly thin OLED display powered by next-gen Apple silicon.',
    cta: 'Shop iPads',
    href: '/shop?category=iPads%20%26%20Tablets',
    image: '/posters/ipad-pro.jpg',
    bgPosition: 'center center',
    bgSize: 'contain',
    imageSide: 'right',
  },
];

export function HeroSlider() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), 6500);
    return () => clearInterval(t);
  }, []);

  const slide = SLIDES[idx];
  const isImageLeft = slide.imageSide === 'left';

  return (
    <section className="relative w-full h-[340px] sm:h-[420px] lg:h-[500px] overflow-hidden rounded-[26px] bg-[#0A0A0A]">
      {/* Full-bleed background image */}
      <div
        key={slide.id}
        role="img"
        aria-label={slide.title}
        className="absolute inset-0 transition-all duration-700"
        style={{
          backgroundImage: `url(${slide.image})`,
          backgroundSize: slide.bgSize,
          backgroundPosition: slide.bgPosition,
          backgroundRepeat: 'no-repeat',
        }}
      />

      {/* Directional scrim flips automatically so the image stays clear */}
      <div
        className={`pointer-events-none absolute inset-0 ${
          isImageLeft
            ? 'bg-gradient-to-l from-[#0A0A0A]/95 via-[#0A0A0A]/60 to-transparent'
            : 'bg-gradient-to-r from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent'
        }`}
      />

      {/* Copy & side-by-side buttons */}
      <div
        className={`relative z-10 h-full flex flex-col justify-center px-7 sm:px-14 lg:px-16 max-w-xl ${
          isImageLeft ? 'ml-auto' : ''
        }`}
      >
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C71A]">
          {slide.eyebrow}
        </span>

        <h1 className="mt-2.5 font-jakarta text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] text-zinc-50 sm:text-5xl lg:text-[54px]">
          {slide.title}
        </h1>

        <p className="mt-3.5 max-w-[36ch] text-sm leading-[1.6] text-zinc-300 sm:text-[15px]">
          {slide.subtitle}
        </p>

        <div className="mt-7 flex items-center gap-3 flex-nowrap">
          <Link
            href={slide.href}
            className="whitespace-nowrap rounded-full bg-zinc-50 px-5 sm:px-6 py-3 text-xs sm:text-sm font-semibold tracking-[-0.01em] text-[#0A0A0A] transition hover:bg-[#F5C71A]"
          >
            {slide.cta}
          </Link>
          <Link
            href="/compare"
            className="whitespace-nowrap rounded-full border border-white/20 bg-white/[0.08] px-5 sm:px-6 py-3 text-xs sm:text-sm font-medium text-zinc-100 backdrop-blur-md transition hover:bg-white/[0.16]"
          >
            Compare
          </Link>
        </div>
      </div>

      {/* Bottom-Left Slide Indicators */}
      <div className="absolute bottom-5 left-7 sm:left-14 lg:left-16 z-20 flex items-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Slide ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              i === idx
                ? 'w-7 bg-[#F5C71A]'
                : 'w-2 bg-white/35 hover:bg-white/70'
            }`}
          />
        ))}
      </div>

      {/* Bottom-Right Controls */}
      <div className="absolute bottom-4 right-6 sm:right-8 z-20 flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/40 text-zinc-100 backdrop-blur-md transition hover:border-[#F5C71A] hover:bg-black/65 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setIdx((i) => (i + 1) % SLIDES.length)}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/40 text-zinc-100 backdrop-blur-md transition hover:border-[#F5C71A] hover:bg-black/65 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
