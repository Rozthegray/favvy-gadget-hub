import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { LogoutButton } from '@/components/LogoutButton';
import { getServerSession } from '@/lib/auth';
import { User, Package, Receipt, LayoutGrid } from 'lucide-react';

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A67C1E]">
              Customer Portal
            </p>
            <h1 className="text-2xl font-extrabold mt-0.5">
              Welcome, {session?.name || 'Valued Customer'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 hover:bg-black hover:text-[#F5C518] text-xs font-bold px-4 py-2 transition"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Overview
            </Link>
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 hover:bg-black hover:text-[#F5C518] text-xs font-bold px-4 py-2 transition"
            >
              <Package className="w-3.5 h-3.5" />
              Orders &amp; History
            </Link>
            <Link
              href="/account/receipts"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 hover:bg-black hover:text-[#F5C518] text-xs font-bold px-4 py-2 transition"
            >
              <Receipt className="w-3.5 h-3.5" />
              Receipts
            </Link>
            <Link
              href="/account/profile"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 hover:bg-black hover:text-[#F5C518] text-xs font-bold px-4 py-2 transition"
            >
              <User className="w-3.5 h-3.5" />
              Profile
            </Link>
            <LogoutButton />
          </div>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
