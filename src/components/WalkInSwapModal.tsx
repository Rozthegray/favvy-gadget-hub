'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, Store, X, Loader2, CheckCircle2 } from 'lucide-react';
import { formatNaira } from '@/lib/format';

export interface SimpleProduct {
  id: string;
  name: string;
  color: string | null;
  priceKobo: number;
  stockCount: number;
}

export function WalkInSwapModal({ products }: { products: SimpleProduct[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'WALK_IN_SALE' | 'SWAP'>('WALK_IN_SALE');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  const inStockProducts = products.filter((p) => p.stockCount > 0);
  const [saleProductId, setSaleProductId] = useState(
    inStockProducts[0]?.id || ''
  );
  const [saleQty, setSaleQty] = useState('1');
  const [salePriceNgn, setSalePriceNgn] = useState(
    inStockProducts[0]
      ? String(Math.round(inStockProducts[0].priceKobo / 100))
      : ''
  );

  const [givenId, setGivenId] = useState(inStockProducts[0]?.id || '');
  const [givenValueNgn, setGivenValueNgn] = useState(
    inStockProducts[0]
      ? String(Math.round(inStockProducts[0].priceKobo / 100))
      : ''
  );
  const [acquiredId, setAcquiredId] = useState('NEW_CUSTOM');
  const [newAcquiredName, setNewAcquiredName] = useState('');
  const [newAcquiredColor, setNewAcquiredColor] = useState('Black');
  const [acquiredValueNgn, setAcquiredValueNgn] = useState('');
  const [cashDiffNgn, setCashDiffNgn] = useState('');

  const handleSaleProductChange = (id: string) => {
    setSaleProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) setSalePriceNgn(String(Math.round(found.priceKobo / 100)));
  };

  const handleGivenChange = (id: string) => {
    setGivenId(id);
    const found = products.find((p) => p.id === id);
    if (found) setGivenValueNgn(String(Math.round(found.priceKobo / 100)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload =
        tab === 'WALK_IN_SALE'
          ? {
              mode: 'WALK_IN_SALE',
              productId: saleProductId,
              quantity: Number(saleQty) || 1,
              priceNgn: Number(salePriceNgn),
              customerNote,
            }
          : {
              mode: 'SWAP',
              givenProductId: givenId,
              givenValueNgn: Number(givenValueNgn),
              acquiredProductId:
                acquiredId === 'NEW_CUSTOM' ? undefined : acquiredId,
              newAcquiredName:
                acquiredId === 'NEW_CUSTOM' ? newAcquiredName : undefined,
              newAcquiredColor:
                acquiredId === 'NEW_CUSTOM' ? newAcquiredColor : undefined,
              acquiredValueNgn: Number(acquiredValueNgn),
              cashDiffNgn: Number(cashDiffNgn || '0'),
              customerNote,
            };

      const res = await fetch('/api/admin/ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');

      setSuccess(
        tab === 'WALK_IN_SALE'
          ? 'Walk-in sale saved & stock deducted!'
          : `Swap deal saved (${data.swapGroupId}) & both stocks updated!`
      );
      setCustomerNote('');
      setNewAcquiredName('');
      router.refresh();

      setTimeout(() => {
        setOpen(false);
        setSuccess('');
      }, 1400);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs px-4 py-2.5 transition cursor-pointer"
      >
        <Store className="w-3.5 h-3.5" />
        Log Walk-In / Swap
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white text-zinc-950 shadow-2xl overflow-hidden border border-zinc-200">
            <div className="bg-black text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#F5C518]">
                  In-Store Quick Log
                </p>
                <h2 className="text-lg font-extrabold">
                  Walk-In Sale or Swap Deal
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-4 bg-zinc-100 border-b border-zinc-200">
              <button
                type="button"
                onClick={() => {
                  setTab('WALK_IN_SALE');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer ${
                  tab === 'WALK_IN_SALE'
                    ? 'bg-black text-[#F5C518] shadow'
                    : 'bg-white text-zinc-700 border border-zinc-200'
                }`}
              >
                <Store className="w-4 h-4" />
                Walk-In Sale
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('SWAP');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer ${
                  tab === 'SWAP'
                    ? 'bg-black text-[#F5C518] shadow'
                    : 'bg-white text-zinc-700 border border-zinc-200'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
                Swap Deal
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold p-3">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-xl bg-black text-[#F5C518] text-xs font-bold p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {success}
                </div>
              )}

              {tab === 'WALK_IN_SALE' ? (
                <>
                  <div>
                    <label className="block text-xs font-extrabold text-zinc-700 mb-1">
                      What did you sell?
                    </label>
                    <select
                      required
                      value={saleProductId}
                      onChange={(e) => handleSaleProductChange(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-semibold"
                    >
                      {inStockProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.color ? `(${p.color})` : ''} —{' '}
                          {p.stockCount} left
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-zinc-700 mb-1">
                        Amount Paid (₦)
                      </label>
                      <input
                        required
                        type="number"
                        value={salePriceNgn}
                        onChange={(e) => setSalePriceNgn(e.target.value)}
                        placeholder="1450000"
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-zinc-700 mb-1">
                        Quantity
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={saleQty}
                        onChange={(e) => setSaleQty(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-bold"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3.5 space-y-3">
                    <p className="text-xs font-extrabold uppercase text-rose-600">
                      1. Phone You Gave Out (-1 Stock)
                    </p>
                    <select
                      required
                      value={givenId}
                      onChange={(e) => handleGivenChange(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold"
                    >
                      {inStockProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatNaira(p.priceKobo)}) — {p.stockCount}{' '}
                          left
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      value={givenValueNgn}
                      onChange={(e) => setGivenValueNgn(e.target.value)}
                      placeholder="Selling Value (₦)"
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-bold"
                    />
                  </div>

                  <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3.5 space-y-3">
                    <p className="text-xs font-extrabold uppercase text-emerald-700">
                      2. Phone Customer Brought In (+1 Stock)
                    </p>
                    <select
                      value={acquiredId}
                      onChange={(e) => setAcquiredId(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold"
                    >
                      <option value="NEW_CUSTOM">
                        + Type New Phone Name (Not in list)
                      </option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.color ? `(${p.color})` : ''}
                        </option>
                      ))}
                    </select>

                    {acquiredId === 'NEW_CUSTOM' && (
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          required
                          value={newAcquiredName}
                          onChange={(e) => setNewAcquiredName(e.target.value)}
                          placeholder="e.g. iPhone 13 Pro 256GB"
                          className="col-span-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold"
                        />
                        <input
                          value={newAcquiredColor}
                          onChange={(e) => setNewAcquiredColor(e.target.value)}
                          placeholder="Color"
                          className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="number"
                        value={acquiredValueNgn}
                        onChange={(e) => setAcquiredValueNgn(e.target.value)}
                        placeholder="Trade-in Value (₦)"
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-bold"
                      />
                      <input
                        required
                        type="number"
                        value={cashDiffNgn}
                        onChange={(e) => setCashDiffNgn(e.target.value)}
                        placeholder="Cash Top-Up (₦)"
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-bold"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-extrabold text-zinc-700 mb-1">
                  Customer Name / Note (Optional)
                </label>
                <input
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="e.g. Emeka - Paid via GTBank transfer"
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-50 text-black font-extrabold py-3.5 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating Stock...
                  </>
                ) : tab === 'WALK_IN_SALE' ? (
                  'Save Walk-In Sale'
                ) : (
                  'Save Swap Deal'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
