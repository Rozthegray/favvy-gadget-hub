import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/Navbar';
import { HeroSlider } from '@/components/HeroSlider';
import { BrandLogoStrip } from '@/components/BrandLogoStrip';
import { BrandLogo } from '@/components/BrandLogo';
import { ProductCard } from '@/components/ProductCard';
import {
  ArrowRight,
  Headphones,
  ShieldCheck,
  RotateCcw,
  Truck,
  Phone,
  MapPin,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

const TRUSTED_BRANDS = [
  'Apple',
  'Samsung',
  'Sony',
  'Microsoft',
  'Nintendo',
  'Valve',
  'JBL',
  'Harman Kardon',
];

const TESTIMONIALS = [
  {
    name: 'Chinedu Okafor',
    role: 'Business Owner',
    quote:
      'Picked up my iPhone 17 Pro Max and MacBook Pro from FavVY Gadgets Hub. Same-day Lagos delivery, sealed box, and zero stress.',
  },
  {
    name: 'Amina Bello',
    role: 'Product Designer',
    quote:
      'Ordered an iPad Air and AirPods Pro—everything matched the exact specs and battery health listed. Easily the cleanest gadget store.',
  },
  {
    name: 'Tunde Adeyemi',
    role: 'Software Developer',
    quote:
      'Swapped my old Samsung for the S26 Ultra. Transparent pricing, instant receipt, and genuine hardware. Highly recommended.',
  },
];

export default async function StorefrontHome() {
  const [flagshipHotDeals, curatedProducts, laptopDeals, watchCover] =
    await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          isFeatured: true,
          OR: [
            { name: { contains: 'iPhone 18', mode: 'insensitive' } },
            { name: { contains: 'iPhone 17', mode: 'insensitive' } },
            { name: { contains: 'Galaxy S26', mode: 'insensitive' } },
            { name: { contains: 'iPhone 16 Pro', mode: 'insensitive' } },
            { name: { contains: 'Galaxy S25 Ultra', mode: 'insensitive' } },
          ],
        },
        orderBy: [{ priceKobo: 'desc' }],
        take: 4,
      }),
      prisma.product.findMany({
        where: {
          isActive: true,
          isFeatured: true,
          brand: { in: TRUSTED_BRANDS },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 40,
      }),
      prisma.product.findMany({
        where: {
          isActive: true,
          category: 'Laptops & MacBooks',
        },
        orderBy: [{ priceKobo: 'desc' }],
        take: 4,
      }),
      prisma.product.findFirst({
        where: {
          isActive: true,
          category: 'Apple Watches',
          name: { contains: 'Watch', mode: 'insensitive' },
        },
        orderBy: [{ priceKobo: 'desc' }],
      }),
    ]);

  const trendingItems =
    flagshipHotDeals.length >= 4
      ? flagshipHotDeals
      : [
          ...flagshipHotDeals,
          ...curatedProducts.filter(
            (p) =>
              p.category === 'Phones' &&
              (p.brand === 'Apple' || p.brand === 'Samsung') &&
              !flagshipHotDeals.some((h) => h.id === p.id)
          ),
        ].slice(0, 4);

  const consoleAndPadItems = curatedProducts
    .filter((p) => p.category === 'Gaming (PS5)')
    .slice(0, 4);

  const featuredItems = curatedProducts
    .filter((p) => !trendingItems.some((t) => t.id === p.id))
    .slice(0, 6);

  const pickImg = (
    predicate: (p: (typeof curatedProducts)[number]) => boolean,
    fallback: string
  ) => curatedProducts.find(predicate)?.images[0] || fallback;

  const TOP_CATEGORIES = [
    {
      name: 'iPhones',
      image: pickImg(
        (p) => p.brand === 'Apple' && p.category === 'Phones',
        '/posters/iphone-18-pro.jpg'
      ),
      href: '/shop?brand=Apple&category=Phones',
    },
    {
      name: 'Samsung',
      image: pickImg(
        (p) => p.brand === 'Samsung' && p.category === 'Phones',
        '/posters/samsung-s26.jpg'
      ),
      href: '/shop?brand=Samsung',
    },
    {
      name: 'PlayStation',
      image: pickImg(
        (p) => p.category === 'Gaming (PS5)',
        '/posters/1.jpg'
      ),
      href: '/shop?category=Gaming%20(PS5)',
    },
    {
      name: 'Watches',
      image: watchCover?.images[0] || '/posters/apple-upgrade.jpg',
      href: '/shop?category=Apple%20Watches',
    },
    {
      name: 'iPads',
      image: pickImg(
        (p) => p.category === 'iPads & Tablets',
        '/posters/1 (1).jpg'
      ),
      href: '/shop?category=iPads%20%26%20Tablets',
    },
    {
      name: 'Speakers',
      image: pickImg((p) => p.category === 'Speakers', '/posters/1 (3).jpg'),
      href: '/shop?category=Speakers',
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-[#0A0A0A]">
      <Navbar />

      <main className="max-w-[1380px] w-full min-w-0 mx-auto px-4 sm:px-8 pt-4 sm:pt-5 pb-16 space-y-12 sm:space-y-16">
        {/* 1. Full-Blend Zoomed-Out Hero Slider */}
        <HeroSlider />

        {/* 2. 4-Column Trust & Service Strip */}
        <section className="grid grid-cols-4 gap-2 sm:gap-6 lg:gap-8 py-2">
          {[
            {
              icon: Headphones,
              title: '24/7 Support',
              desc: 'We provide you 24/7 dedicated customer support.',
            },
            {
              icon: ShieldCheck,
              title: 'Secure Payment Method',
              desc: 'Verified Paystack & bank transfer protection.',
            },
            {
              icon: RotateCcw,
              title: 'Money Return Policy',
              desc: 'Transparent warranty & easy return coverage.',
            },
            {
              icon: Truck,
              title: 'Fast Delivery Service',
              desc: 'Same-day Lagos dispatch & nationwide shipping.',
            },
          ].map((item) => (
            <div key={item.title} className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[transparent] text-[#F5C71A] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h3 className="font-jakarta text-[11px] sm:text-sm font-bold text-[#0A0A0A] leading-tight">
                  {item.title}
                </h3>
                <p className="hidden sm:block text-xs text-neutral-500 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </section>

        {/* 3. Explore Top Categories — Small Borderless Cards, Full Image Fit */}
        <section className="space-y-8 text-center">
          <div className="space-y-1.5">
            <h2 className="font-jakarta text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A0A0A]">
              Explore Top Categories
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
              Discover the latest smartphones, laptops, watches, and consoles —
              all in one place.
            </p>
          </div>

          <div className="flex sm:grid sm:grid-cols-6 gap-5 items-start overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TOP_CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                href={cat.href}
                className="group flex flex-col items-center gap-2.5 shrink-0 snap-start min-w-[92px] sm:min-w-0"
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 p-2 bg-white flex items-center justify-center overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[#0A0A0A] group-hover:text-[#C69214] transition">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Hot Deals — iPhone & Samsung */}
        <section id="trending" className="space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-jakarta text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
                Hot Deals — iPhone &amp; Samsung
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                iPhone 18, iPhone 17 &amp; Galaxy S26 lineup
              </p>
            </div>
            <Link
              href="/shop?brand=Apple&category=Phones"
              className="text-xs font-bold text-[#0A0A0A] hover:text-[#C69214] inline-flex items-center gap-1"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 min-w-0">
            {trendingItems.map((p) => (
              <ProductCard key={p.id} product={{ ...p, badgeText: 'Hot' }} />
            ))}
          </div>
        </section>

        {/* 5. Dual Collection Posters */}
        <section
          id="collections"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <Link
            href="/shop?category=iPads%20%26%20Tablets"
            className="group relative h-[260px] sm:h-[320px] rounded-[24px] overflow-hidden block bg-[#DDF0FA]"
          >
            <img
              src="/posters/ipad-air.jpg"
              alt="iPad Air Collection"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5C71A]">
                  APPLE TABLETS
                </p>
                <h3 className="font-jakarta text-2xl sm:text-3xl font-extrabold text-white mt-1 leading-tight">
                  iPad Air Collection
                </h3>
              </div>
              <span className="shrink-0 bg-white text-black group-hover:bg-[#F5C71A] text-xs font-bold px-5 py-2.5 rounded-full transition">
                Buy Now
              </span>
            </div>
          </Link>

          <Link
            href="/shop?category=Gaming%20(PS5)"
            className="group relative h-[260px] sm:h-[320px] rounded-[24px] overflow-hidden block bg-[#0A0A0A]"
          >
            <img
              src="/posters/ps5-pro.webp"
              alt="PlayStation 5 Pro"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5C71A]">
                  CONSOLE GAMING
                </p>
                <h3 className="font-jakarta text-2xl sm:text-3xl font-extrabold text-white mt-1 leading-tight">
                  PS5 &amp; Controllers
                </h3>
              </div>
              <span className="shrink-0 bg-white text-black group-hover:bg-[#F5C71A] text-xs font-bold px-5 py-2.5 rounded-full transition">
                Buy Now
              </span>
            </div>
          </Link>
        </section>

        {/* 6. Laptop Deals */}
        {laptopDeals.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-end justify-between">
              <h2 className="font-jakarta text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
                Laptop Deals
              </h2>
              <Link
                href="/shop?category=Laptops%20%26%20MacBooks"
                className="text-xs font-bold text-neutral-500 hover:text-[#0A0A0A] inline-flex items-center gap-1"
              >
                View All
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
              {laptopDeals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* 7. Consoles, PS5 & Gaming Pads */}
        {consoleAndPadItems.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-end justify-between">
              <h2 className="font-jakarta text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
                Consoles, PS5 &amp; Gaming Pads
              </h2>
              <Link
                href="/shop?category=Gaming%20(PS5)"
                className="text-xs font-bold text-[#0A0A0A] hover:text-[#C69214] inline-flex items-center gap-1"
              >
                All Gaming
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
              {consoleAndPadItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* 8. Split Feature: JBL Poster Left + Featured Products Right */}
        <section
          id="featured"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <Link
            href="/shop?category=Speakers"
            className="lg:col-span-4 lg:sticky lg:top-20 group relative rounded-[24px] overflow-hidden block aspect-[4/5] bg-[#0A0A0A]"
          >
            <img
              src="/posters/jbl-poster.jpg"
              alt="JBL Louder Than Limits"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </Link>

          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-end justify-between">
              <h2 className="font-jakarta text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
                Featured Products
              </h2>
              <Link
                href="/shop"
                className="text-xs font-bold text-[#0A0A0A] hover:text-[#C69214] inline-flex items-center gap-1"
              >
                Browse All
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10 min-w-0">
              {featuredItems.map((p) => (
                <ProductCard key={p.id} product={{ ...p, badgeText: 'Hot' }} />
              ))}
            </div>
          </div>
        </section>

        {/* 9. Shop by Brand Sliding Strip */}
        <BrandLogoStrip />

        {/* 10. What People Say About Us */}
        <section className="space-y-6">
          <h2 className="font-jakarta text-2xl font-extrabold tracking-tight text-[#0A0A0A]">
            What People Say About Us
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-neutral-200/80 bg-white p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-full bg-[#E4E4E4] text-[#F5C71A] font-jakarta font-extrabold text-sm flex items-center justify-center">
                    {t.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <span className="font-jakarta text-4xl leading-none text-[#F5C71A] font-extrabold">
                    &rdquo;
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {t.quote}
                </p>

                <div className="pt-2">
                  <p className="text-sm font-extrabold text-[#0A0A0A]">
                    {t.name}{' '}
                    <span className="font-normal text-xs text-neutral-400">
                      {t.role}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 11. Seamless Pure-White Editorial: iPhone Duo & Swap */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center pt-2">
          <div className="space-y-4 text-center">
            <img
              src="/posters/iphone-duo-tradein.jpg"
              alt="Trade In Your Device"
              className="w-full max-h-64 object-contain mx-auto"
            />
            <h3 className="font-jakarta text-xl sm:text-2xl font-extrabold">
              Swap &amp; Upgrade Instantly
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto">
              Bring your current device and top up toward the latest flagship.
            </p>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 bg-[#0A0A0A] text-[#F5C71A] hover:bg-[#F5C71A] hover:text-[#0A0A0A] text-xs font-bold px-6 py-2.5 rounded-full transition"
            >
              Compare Before You Swap
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4 text-center">
            <img
              src="/posters/apple-upgrade.jpg"
              alt="Upgrade Your Ecosystem"
              className="w-full max-h-64 object-contain mx-auto"
            />
            <h3 className="font-jakarta text-xl sm:text-2xl font-extrabold">
              Complete Your Setup
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto">
              MacBooks, iPads, iPhones, and Apple Watches with same-day Lagos
              dispatch.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 bg-[#0A0A0A] text-white hover:bg-[#F5C71A] hover:text-[#0A0A0A] text-xs font-bold px-6 py-2.5 rounded-full transition"
            >
              Shop All Devices
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* 12. Jet-Black Brand Footer */}
      <footer className="bg-[#0A0A0A] text-zinc-300 mt-10">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
              FavVY Gadgets Hub is your trusted destination for verified
              smartphones, laptops, consoles, and accessories — from brand-new
              flagships to Grade-A UK-used devices.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-jakarta text-sm font-extrabold text-white">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/account" className="hover:text-[#F5C71A]">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#F5C71A]">
                  Cart &amp; Checkout
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[#F5C71A]">
                  Compare &amp; Swap
                </Link>
              </li>
              <li>
                <Link href="/account/orders" className="hover:text-[#F5C71A]">
                  Order History
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-jakarta text-sm font-extrabold text-white">
              Top Collection
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link
                  href="/shop?brand=Apple&category=Phones"
                  className="hover:text-[#F5C71A]"
                >
                  iPhones
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?brand=Samsung"
                  className="hover:text-[#F5C71A]"
                >
                  Samsung Galaxy
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Laptops%20%26%20MacBooks"
                  className="hover:text-[#F5C71A]"
                >
                  Laptops &amp; MacBooks
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Gaming%20(PS5)"
                  className="hover:text-[#F5C71A]"
                >
                  PlayStation &amp; Consoles
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Apple%20Watches"
                  className="hover:text-[#F5C71A]"
                >
                  Smart Watches
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-jakarta text-sm font-extrabold text-white">
              Contact &amp; Locations
            </h4>
            <div className="space-y-2 text-xs text-zinc-400">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#F5C71A] shrink-0" />
                <span>WhatsApp / Call: +234 700 000 0000</span>
              </p>
              <p className="flex items-start gap-2 pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#F5C71A] shrink-0 mt-0.5" />
                <span>Computer Village, Ikeja, Lagos.</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#F5C71A] shrink-0 mt-0.5" />
                <span>Admiralty Way, Lekki Phase 1, Lagos.</span>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-900">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <p>© 2026 FavVY Gadgets Hub. All rights reserved.</p>
            <Link href="/admin" className="hover:text-[#F5C71A]">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
