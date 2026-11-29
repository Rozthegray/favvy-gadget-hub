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
    image: '/posters/2.jpg',
    bgPosition: 'center center',
    bgSize: 'contain',
    imageSide: 'right',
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
    bgSize: 'cover',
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
    <section className="relative w-full h-[200px] sm:h-[420px] lg:h-[500px] overflow-hidden rounded-xl sm:rounded-2xl sm:rounded-[8px] bg-[#0A0A0A]">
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

      {/* Mobile: subtle bottom scrim so the device name pops cleanly without hiding the image */}
      <div className="pointer-events-none absolute inset-0 sm:hidden bg-gradient-to-t from-[#0A0A0A]/85 via-[#0A0A0A]/20 to-transparent" />

      {/* Desktop: directional scrim */}
      <div
        className={`pointer-events-none hidden sm:block absolute inset-0 ${
          isImageLeft
            ? 'bg-gradient-to-l from-[#0A0A0A]/95 via-[#0A0A0A]/60 to-transparent'
            : 'bg-gradient-to-r from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent'
        }`}
      />

      {/* Mobile tap target across the whole banner */}
      <Link
        href={slide.href}
        aria-label={slide.title}
        className="sm:hidden absolute inset-0 z-10"
      />

      {/* Copy: Mobile shows ONLY device name; Desktop shows full copy + buttons */}
      <div
        className={`relative z-10 h-full flex flex-col justify-end pb-9 sm:pb-0 sm:justify-center px-5 sm:px-14 lg:px-16 max-w-xl pointer-events-none sm:pointer-events-auto ${
          isImageLeft ? 'sm:ml-auto' : ''
        }`}
      >
        <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C71A]">
          {slide.eyebrow}
        </span>

        <h1 className="sm:mt-2.5 font-jakarta text-2xl font-extrabold leading-[1.06] tracking-[-0.03em] text-zinc-50 sm:text-5xl lg:text-[54px]">
          {slide.title}
        </h1>

        <p className="hidden sm:block mt-3.5 max-w-[36ch] text-[15px] leading-[1.6] text-zinc-300">
          {slide.subtitle}
        </p>

        <div className="hidden sm:flex mt-7 items-center gap-3 flex-nowrap">
          <Link
            href={slide.href}
            className="whitespace-nowrap rounded-full bg-zinc-50 px-6 py-3 text-sm font-semibold tracking-[-0.01em] text-[#0A0A0A] transition hover:bg-[#F5C71A]"
          >
            {slide.cta}
          </Link>
          <Link
            href="/compare"
            className="whitespace-nowrap rounded-full border border-white/20 bg-white/[0.08] px-6 py-3 text-sm font-medium text-zinc-100 backdrop-blur-md transition hover:bg-white/[0.16]"
          >
            Compare
          </Link>
        </div>
      </div>

      {/* Bottom-Left Slide Indicators */}
      <div className="absolute bottom-3.5 sm:bottom-5 left-5 sm:left-14 lg:left-16 z-20 flex items-center gap-1.5 sm:gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Slide ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              i === idx
                ? 'w-6 sm:w-7 bg-[#F5C71A]'
                : 'w-1.5 sm:w-2 bg-white/35 hover:bg-white/70'
            }`}
          />
        ))}
      </div>

      {/* Bottom-Right Controls */}
      <div className="absolute bottom-2.5 sm:bottom-4 right-4 sm:right-8 z-20 flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
          className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-zinc-100 backdrop-blur-md transition hover:border-[#F5C71A] hover:bg-black/65 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setIdx((i) => (i + 1) % SLIDES.length)}
          className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-zinc-100 backdrop-blur-md transition hover:border-[#F5C71A] hover:bg-black/65 cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    </section>
  );
}
