'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Search,
  ShoppingCart,
  ArrowLeftRight,
  User,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { BrandLogo } from '@/components/BrandLogo';

interface NavUser {
  name: string;
  role: 'CUSTOMER' | 'STAFF' | 'ADMIN';
}

const MOBILE_NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Shop All Devices', href: '/shop' },
  { label: 'iPhones', href: '/shop?brand=Apple&category=Phones' },
  { label: 'Samsung Galaxy', href: '/shop?brand=Samsung' },
  { label: 'PlayStation & Consoles', href: '/shop?category=Gaming%20(PS5)' },
  { label: 'Laptops & MacBooks', href: '/shop?category=Laptops%20%26%20MacBooks' },
  { label: 'Smart Watches', href: '/shop?category=Apple%20Watches' },
  { label: 'iPads & Tablets', href: '/shop?category=iPads%20%26%20Tablets' },
  { label: 'Speakers & Audio', href: '/shop?category=Speakers' },
  { label: 'Compare & Swap', href: '/compare' },
];

export function Navbar() {
  const pathname = usePathname();
  const count = useCartStore((s) => s.totalCount());
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);

  useEffect(() => {
    setMounted(true);
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  }, []);

  // Lock background scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const portalHref = !user ? '/login' : isAdmin ? '/admin' : '/account';
  const adminHref = isAdmin ? '/admin' : '/login?next=/admin';

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition ${
      active
        ? 'text-[#0A0A0A] font-semibold'
        : 'text-zinc-500 hover:text-[#0A0A0A]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-neutral-100">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Hamburger + Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 -ml-1 rounded-xl text-[#0A0A0A] hover:bg-neutral-100 transition cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandLogo />
          </div>

          {/* Center: Desktop Links */}
          <nav className="hidden md:flex items-center gap-7">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>
            <Link href="/shop" className={navLinkClass(pathname === '/shop')}>
              Shop All
            </Link>
            <Link
              href="/shop?brand=Apple&category=Phones"
              className={navLinkClass(false)}
            >
              iPhones
            </Link>
            <Link href="/shop?brand=Samsung" className={navLinkClass(false)}>
              Samsung
            </Link>
            <Link
              href="/shop?category=Gaming%20(PS5)"
              className={navLinkClass(false)}
            >
              Consoles
            </Link>
            <Link
              href="/compare"
              className={`${navLinkClass(pathname === '/compare')} inline-flex items-center gap-1.5`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#C69214]" />
              Compare
            </Link>
          </nav>

          {/* Right: Search, Cart, Account & Admin Access */}
          <div className="flex items-center gap-2 sm:gap-3 text-[#0A0A0A]">
            <Link
              href="/shop"
              aria-label="Browse catalog"
              className="p-2 rounded-full hover:bg-neutral-100 transition"
            >
              <Search className="w-4 h-4" />
            </Link>

            <Link
              href="/checkout"
              aria-label="Cart"
              className="relative p-2 rounded-full hover:bg-neutral-100 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-gradient-to-b from-[#FFE047] via-[#F5C71A] to-[#C69214] text-[#0A0A0A] text-[10px] font-extrabold flex items-center justify-center">
                {mounted ? count : 0}
              </span>
            </Link>

            <Link
              href={adminHref}
              title={isAdmin ? 'Admin Dashboard' : 'Admin Login'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-neutral-200 hover:border-[#0A0A0A] text-[#0A0A0A] text-xs font-bold px-3 py-1.5 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#C69214]" />
              <span>Admin</span>
            </Link>

            <Link
              href={portalHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] text-white hover:bg-[#F5C71A] hover:text-[#0A0A0A] text-xs font-bold px-3.5 sm:px-4 py-2 transition"
            >
              <User className="w-3.5 h-3.5" />
              <span>
                {!mounted || !user
                  ? 'Sign In'
                  : isAdmin
                  ? 'Dashboard'
                  : 'Account'}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative z-10 w-[82vw] max-w-xs h-full bg-[#0A0A0A] text-white flex flex-col shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-900 shrink-0">
              <BrandLogo dark />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
              <p className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F5C71A]">
                Storefront
              </p>
              {MOBILE_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between px-3 py-3 rounded-xl text-sm font-semibold text-zinc-200 hover:bg-zinc-900 hover:text-[#F5C71A] transition"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-zinc-600" />
                </Link>
              ))}
            </nav>

            {/* Bottom Account & Admin Login Actions */}
            <div className="p-4 border-t border-zinc-900 space-y-2.5 shrink-0">
              <Link
                href={portalHref}
                onClick={() => setMobileOpen(false)}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#F5C71A] text-[#0A0A0A] text-xs font-extrabold py-3 transition"
              >
                <User className="w-4 h-4" />
                <span>
                  {!mounted || !user
                    ? 'Customer Sign In / Register'
                    : isAdmin
                    ? 'Open Admin Dashboard'
                    : 'My Account & Orders'}
                </span>
              </Link>

              <Link
                href={adminHref}
                onClick={() => setMobileOpen(false)}
                className="w-full flex items-center justify-center gap-2 rounded-full border border-zinc-800 hover:border-[#F5C71A] text-zinc-200 hover:text-[#F5C71A] text-xs font-bold py-2.5 transition"
              >
                <ShieldCheck className="w-4 h-4 text-[#F5C71A]" />
                <span>{isAdmin ? 'Admin Command Center' : 'Admin Login'}</span>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
