'use client';

import { Printer } from 'lucide-react';

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-full bg-black text-[#F5C518] text-xs font-bold px-5 py-2.5 cursor-pointer print:hidden"
    >
      <Printer className="w-3.5 h-3.5" />
      Print / Save PDF
    </button>
  );
}
