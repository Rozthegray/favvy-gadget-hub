'use client';

import { useState } from 'react';
import { formatCondition, formatNaira } from '@/lib/format';
import { Trophy } from 'lucide-react';

interface CompareProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  condition: string;
  priceKobo: number;
  batteryHealth: number | null;
  storage: string | null;
  simType: string | null;
  images: string[];
  specs: Record<string, string>;
}

export function CompareClient({
  products,
  initialSlug1,
}: {
  products: CompareProduct[];
  initialSlug1?: string;
}) {
  const [slug1, setSlug1] = useState(
    initialSlug1 || products[0]?.slug || ''
  );
  const [slug2, setSlug2] = useState(
    products[1]?.slug || products[0]?.slug || ''
  );

  const p1 = products.find((p) => p.slug === slug1) || products[0];
  const p2 =
    products.find((p) => p.slug === slug2) || products[1] || products[0];

  if (!p1 || !p2) {
    return <p className="text-zinc-500">Add at least 2 products to compare.</p>;
  }

  const betterValueId = p1.priceKobo <= p2.priceKobo ? p1.id : p2.id;

  const rows = [
    {
      label: 'Price',
      v1: formatNaira(p1.priceKobo),
      v2: formatNaira(p2.priceKobo),
    },
    {
      label: 'Condition',
      v1: formatCondition(p1.condition),
      v2: formatCondition(p2.condition),
    },
    {
      label: 'Battery Health',
      v1: p1.batteryHealth ? `${p1.batteryHealth}%` : 'N/A',
      v2: p2.batteryHealth ? `${p2.batteryHealth}%` : 'N/A',
    },
    { label: 'Storage', v1: p1.storage || '—', v2: p2.storage || '—' },
    { label: 'SIM Type', v1: p1.simType || '—', v2: p2.simType || '—' },
    {
      label: 'Processor',
      v1: p1.specs?.Chip || '—',
      v2: p2.specs?.Chip || '—',
    },
    {
      label: 'Display',
      v1: p1.specs?.Display || '—',
      v2: p2.specs?.Display || '—',
    },
    {
      label: 'Camera',
      v1: p1.specs?.Camera || '—',
      v2: p2.specs?.Camera || '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { val: slug1, set: setSlug1, label: 'Device A', item: p1 },
          { val: slug2, set: setSlug2, label: 'Device B', item: p2 },
        ].map((slot) => (
          <div
            key={slot.label}
            className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {slot.label}
              </span>
              {betterValueId === slot.item.id && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518] text-zinc-950 text-xs font-extrabold px-2.5 py-0.5">
                  <Trophy className="w-3 h-3" />
                  Better Value Pick
                </span>
              )}
            </div>

            <select
              value={slot.val}
              onChange={(e) => slot.set(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2.5 text-sm font-semibold text-zinc-950"
            >
              {products.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name} ({formatNaira(p.priceKobo)})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-4">
              <img
                src={slot.item.images[0] || ''}
                alt={slot.item.name}
                className="w-20 h-20 rounded-xl object-cover bg-zinc-100 border border-zinc-200"
              />
              <div>
                <h3 className="font-bold text-zinc-950">{slot.item.name}</h3>
                <p className="text-lg font-extrabold text-[#B89225] mt-0.5">
                  {formatNaira(slot.item.priceKobo)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-zinc-950 text-white">
            <tr>
              <th className="py-3.5 px-5 font-bold text-[#F5C518] w-1/4">
                Specification
              </th>
              <th className="py-3.5 px-5 font-bold w-3/8">{p1.name}</th>
              <th className="py-3.5 px-5 font-bold w-3/8">{p2.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-zinc-50">
                <td className="py-3.5 px-5 font-semibold text-zinc-600">
                  {row.label}
                </td>
                <td className="py-3.5 px-5 font-bold text-zinc-950">
                  {row.v1}
                </td>
                <td className="py-3.5 px-5 font-bold text-zinc-950">
                  {row.v2}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
