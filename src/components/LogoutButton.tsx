'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function LogoutButton({ dark = false }: { dark?: boolean }) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className={`inline-flex items-center gap-1.5 rounded-full text-xs font-bold px-3.5 py-2 transition cursor-pointer ${
        dark
          ? 'border border-zinc-800 text-zinc-300 hover:border-[#F5C518] hover:text-[#F5C518]'
          : 'border border-neutral-200 text-neutral-700 hover:border-black hover:text-black'
      }`}
    >
      <LogOut className="w-3.5 h-3.5" />
      Sign Out
    </button>
  );
}
