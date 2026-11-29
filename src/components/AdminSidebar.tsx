'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from '@/components/LogoutButton';
import { BrandLogo } from '@/components/BrandLogo';
import {
  LayoutDashboard,
  Boxes,
  ShoppingBag,
  PackagePlus,
  Camera,
  FileSpreadsheet,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';

interface NavSection {
  title: string;
  items: {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Command',
    items: [
      { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
      { label: 'Orders & Dispatch', href: '/admin/orders', icon: ShoppingBag },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { label: 'Total Inventory', href: '/admin/inventory', icon: Boxes, exact: true },
      { label: 'Quick Restock', href: '/admin/inventory/restock', icon: PackagePlus },
      { label: 'AI Snap-to-List', href: '/admin/inventory/add', icon: Camera },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Notebook Sync', href: '/admin/reconcile', icon: FileSpreadsheet },
    ],
  },
];

export function AdminSidebar({
  adminName,
  adminEmail,
}: {
  adminName: string;
  adminEmail: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0A0A0A] border-r border-zinc-900 text-white">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-900 shrink-0">
        <BrandLogo dark />

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">
              {section.title}
            </p>
            {section.items.map((item) => {
              const active = isActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-[#F5C71A] text-[#0A0A0A]'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}

        {/* Storefront Shortcut */}
        <div className="pt-3 border-t border-zinc-900">
          <Link
            href="/"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:bg-zinc-900 hover:text-white transition"
          >
            <span>Live Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </nav>

      {/* Admin Profile & Sign Out */}
      <div className="p-4 border-t border-zinc-900 space-y-3 shrink-0">
        <div className="px-1">
          <p className="text-xs font-extrabold text-white truncate">{adminName}</p>
          <p className="text-[11px] text-zinc-500 truncate">{adminEmail}</p>
        </div>
        <div className="w-full">
          <LogoutButton dark />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 h-16 bg-[#0A0A0A] border-b border-zinc-900 px-4 flex items-center justify-between">
        <BrandLogo dark />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl border border-zinc-800 text-zinc-200 hover:border-[#F5C71A] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-40">
        {sidebarContent}
      </aside>
    </>
  );
}
