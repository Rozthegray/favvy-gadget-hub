'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BrandItem {
  name: string;
  href: string;
  renderLogo: () => React.ReactNode;
}

const BRANDS: BrandItem[] = [
  {
    name: 'Apple',
    href: '/shop?brand=Apple&category=Phones',
    renderLogo: () => (
      <span className="inline-flex items-center gap-2 text-[#0A0A0A]">
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
        </svg>
        <span className="font-jakarta text-lg font-extrabold tracking-[-0.03em]">
          Apple
        </span>
      </span>
    ),
  },
  {
    name: 'Samsung',
    href: '/shop?brand=Samsung',
    renderLogo: () => (
      <span className="inline-flex flex-col items-center leading-none text-[#0A0A0A]">
        <span className="font-jakarta text-base sm:text-lg font-black tracking-[0.22em]">
          SAMSUNG
        </span>
        <span className="mt-1 h-[3px] w-14 rounded-full bg-current" />
      </span>
    ),
  },
  {
    name: 'Google Pixel',
    href: '/shop?brand=Google',
    renderLogo: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
          />
        </svg>
        <span className="font-jakarta text-lg font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
          Pixel
        </span>
      </span>
    ),
  },
  {
    name: 'Infinix',
    href: '/shop?brand=Infinix',
    renderLogo: () => (
      <span className="inline-flex items-center gap-1.5 text-[#0A0A0A]">
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M4 17L10 7h3l-6 10H4zm7 0L17 7h3l-6 10h-3z" />
        </svg>
        <span className="font-jakarta text-lg font-extrabold tracking-[-0.02em]">
          Infinix
        </span>
      </span>
    ),
  },
  {
    name: 'OnePlus',
    href: '/shop?brand=OnePlus',
    renderLogo: () => (
      <span className="inline-flex items-center gap-1.5 text-[#0A0A0A]">
        <span className="w-5 h-5 rounded-[4px] border-2 border-current flex items-center justify-center font-jakarta text-[11px] font-black leading-none">
          1+
        </span>
        <span className="font-jakarta text-lg font-extrabold tracking-[-0.02em]">
          OnePlus
        </span>
      </span>
    ),
  },
  {
    name: 'Huawei',
    href: '/shop?brand=Huawei',
    renderLogo: () => (
      <span className="inline-flex items-center gap-2 text-[#0A0A0A]">
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12 11.2c-1.8-2.6-4.2-4.4-6.8-5.2.3 2.9 1.7 5.3 4.1 6.7-2.7.2-5 1.3-6.8 3.2 2.6.7 5.2.3 7.5-1.2-.9 2.3-.9 4.7 0 6.8 1.5-2.1 2-4.5 1.7-7 .8 2.4 2.3 4.3 4.6 5.4.3-2.5-.5-4.8-2.3-6.6 2.5.4 4.8-.3 6.7-2-2.4-.7-4.8-.5-7.4.5z" />
        </svg>
        <span className="font-jakarta text-base font-black tracking-[0.14em]">
          HUAWEI
        </span>
      </span>
    ),
  },
  {
    name: 'Vivo iQOO',
    href: '/shop?brand=iQOO',
    renderLogo: () => (
      <span className="inline-flex items-center gap-1.5 text-[#0A0A0A]">
        <span className="px-1.5 py-0.5 rounded bg-[#0A0A0A] text-[#F5C71A] font-jakarta text-xs font-black tracking-wider">
          iQOO
        </span>
        <span className="font-jakarta text-sm font-bold text-neutral-600">
          vivo
        </span>
      </span>
    ),
  },
  {
    name: 'PlayStation',
    href: '/shop?category=Gaming%20(PS5)',
    renderLogo: () => (
      <span className="inline-flex items-center gap-2 text-[#0A0A0A]">
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M8.985 2.596v17.548l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.181.76.814.76 1.505v5.876c2.441 1.193 4.362-.002 4.362-3.317 0-3.454-1.282-4.77-4.704-5.938-1.404-.49-3.418-.996-5.127-.027zm-6.418 13.71c-1.872.608-2.067 1.797-.51 2.371 1.787.648 4.643.844 7.064.426l.237-.04v-2.15l-.494.157c-1.564.486-3.71.454-5.217-.096-.834-.304-.717-.77.12-1.05l3.01-1.01v-2.05l-4.687 1.592zm18.926 1.193c-1.456.512-3.163.844-4.749.946l-.405.025v2.265l.743-.07c2.226-.214 4.353-.758 5.83-1.498 1.073-.538 1.006-1.36-.126-1.766-1.02-.365-2.393-.444-3.736-.232l-.44.072v1.91l.232-.034c.84-.122 1.638-.068 2.094.104.354.132.275.34-.118.478z" />
        </svg>
        <span className="font-jakarta text-base font-extrabold tracking-tight">
          PlayStation
        </span>
      </span>
    ),
  },
  {
    name: 'JBL',
    href: '/shop?category=Speakers',
    renderLogo: () => (
      <span className="inline-flex items-center font-jakarta text-xl font-black tracking-[0.06em] text-[#0A0A0A]">
        JBL
      </span>
    ),
  },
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
        className="flex items-center gap-10 sm:gap-12 overflow-x-auto py-4 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BRANDS.map((b) => (
          <Link
            key={b.name}
            href={b.href}
            aria-label={b.name}
            className="snap-start shrink-0 opacity-85 hover:opacity-100 hover:scale-105 transition-all"
          >
            {b.renderLogo()}
          </Link>
        ))}
      </div>
    </section>
  );
}
