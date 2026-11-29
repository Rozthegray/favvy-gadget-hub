'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  PlusCircle,
} from 'lucide-react';
import { formatNaira } from '@/lib/format';
import { GADGET_CATEGORIES } from '@/lib/categories';

interface StagingRow {
  lineIndex: number;
  approved: boolean;
  createNewProduct?: boolean;
  newProductName?: string;
  newProductBrand?: string;
  newProductCategory?: string;
  newProductCondition?: 'BRAND_NEW' | 'OPEN_BOX' | 'UK_USED_GRADE_A' | 'UK_USED_GRADE_B';
  newPriceNgn?: number;
  sourceType: string;
  action: string;
  rawText: string;
  matchedProductId: string;
  matchedProductName: string;
  color: string;
  photoQty: number;
  systemStock: number | null;
  qtyDelta: number;
  unitValueKobo: number;
  possibleDuplicate: boolean;
}

export default function WeeklyReconcilePage() {
  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [batchId, setBatchId] = useState('');
  const [rows, setRows] = useState<StagingRow[]>([]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');
    setSuccess('');
    setRows([]);

    try {
      const fd = new FormData();
      fd.append('image', file);

      const res = await fetch('/api/admin/reconcile/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Could not scan image');

      const enriched: StagingRow[] = (data.rows || []).map(
        (r: StagingRow, i: number) => ({
          ...r,
          lineIndex: r.lineIndex ?? i,
          createNewProduct: !r.matchedProductId,
          newProductName: r.matchedProductName || r.rawText,
          newProductBrand:
            (r.matchedProductName || r.rawText).split(/\s+/)[0] || 'Apple',
          newProductCategory: 'Phones',
          newProductCondition: 'UK_USED_GRADE_A',
          newPriceNgn:
            r.unitValueKobo && r.unitValueKobo > 0
              ? Math.round(r.unitValueKobo / 100)
              : 250000,
          approved: Boolean(r.matchedProductId) ? r.approved : true,
        })
      );

      setBatchId(data.batchId);
      setRows(enriched);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setUploading(false);
    }
  };

  const updateRow = (idx: number, patch: Partial<StagingRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.lineIndex === idx ? { ...r, ...patch } : r))
    );
  };

  const handleCommit = async () => {
    if (!batchId) return;
    setCommitting(true);
    setError('');

    try {
      const res = await fetch('/api/admin/reconcile/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId, rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Commit failed');

      setSuccess(
        `Done! ${data.committedCount} product & stock update(s) synced to live inventory.`
      );
      setRows([]);
      setBatchId('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const approvedCount = rows.filter(
    (r) => r.approved && (r.matchedProductId || r.createNewProduct)
  ).length;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#F5C518]">
              Weekly Stock Check
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold mt-1">
              Notebook &amp; Screenshot Sync
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Upload a photo of your sales book or WhatsApp receipts. Unlisted
              devices can be created directly into your catalog.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 hover:border-[#F5C518] text-xs font-semibold px-4 py-2.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Orders
          </Link>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 p-4 text-sm font-semibold">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-2xl bg-[#F5C518]/15 border border-[#F5C518]/50 text-[#F5C518] p-4 text-sm font-bold flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              {success}
            </span>
            <Link href="/admin/inventory" className="underline text-xs text-white">
              View Inventory →
            </Link>
          </div>
        )}

        <label className="flex flex-col items-center justify-center h-48 rounded-3xl border-2 border-dashed border-zinc-700 hover:border-[#F5C518] bg-zinc-950 cursor-pointer transition">
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-[#F5C518]">
              <Sparkles className="w-7 h-7 animate-pulse" />
              <p className="text-sm font-bold">
                Reading handwriting &amp; checking duplicates...
              </p>
            </div>
          ) : (
            <div className="text-center space-y-2 p-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#F5C518] text-black flex items-center justify-center">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold">
                Tap to upload notebook photo or receipt screenshot
              </p>
              <p className="text-xs text-zinc-500">
                Duplicate photos are blocked automatically
              </p>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={uploading}
            onChange={handleUpload}
            className="hidden"
          />
        </label>

        {rows.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-extrabold">
                Review Extracted Lines ({approvedCount} selected)
              </h2>
              <button
                type="button"
                disabled={committing || approvedCount === 0}
                onClick={handleCommit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-40 text-black font-extrabold text-sm px-5 py-2.5 cursor-pointer transition"
              >
                {committing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  `Approve & Sync ${approvedCount} Update(s)`
                )}
              </button>
            </div>

            <div className="space-y-3">
              {rows.map((row) => {
                const isNew = !row.matchedProductId;
                return (
                  <div
                    key={row.lineIndex}
                    className={`rounded-2xl border p-4 space-y-3 transition ${
                      row.approved
                        ? 'border-[#F5C518]/60 bg-zinc-950'
                        : 'border-zinc-800 bg-black opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={row.approved}
                          onChange={() =>
                            updateRow(row.lineIndex, {
                              approved: !row.approved,
                              createNewProduct: isNew ? !row.approved : false,
                            })
                          }
                          className="mt-1 accent-[#F5C518] w-4 h-4 cursor-pointer"
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-white">
                              {row.matchedProductName || row.rawText}
                            </span>
                            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-bold text-zinc-300">
                              {row.sourceType === 'TALLY'
                                ? 'Shelf Count'
                                : row.action.replace('_', ' ')}
                            </span>
                            {row.possibleDuplicate && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-300 px-2 py-0.5 text-[11px] font-bold">
                                <AlertTriangle className="w-3 h-3" />
                                Possible Duplicate
                              </span>
                            )}
                            {isNew && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518]/20 text-[#F5C518] px-2 py-0.5 text-[11px] font-bold">
                                <PlusCircle className="w-3 h-3" />
                                New Product
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400">
                            From photo: &ldquo;{row.rawText}&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs text-zinc-400">
                          Value:{' '}
                          <b className="text-white">
                            {formatNaira(
                              isNew && row.newPriceNgn
                                ? row.newPriceNgn * 100
                                : row.unitValueKobo
                            )}
                          </b>
                        </p>
                        <p
                          className={`text-base font-extrabold ${
                            (isNew ? Math.max(1, row.photoQty || 1) : row.qtyDelta) > 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {isNew
                            ? `+${Math.max(1, row.photoQty || 1)} New Stock`
                            : row.qtyDelta > 0
                            ? `+${row.qtyDelta} Stock`
                            : `${row.qtyDelta} Stock`}
                        </p>
                      </div>
                    </div>

                    {isNew && row.approved && (
                      <div className="pt-3 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <input
                          type="text"
                          value={row.newProductName || ''}
                          onChange={(e) =>
                            updateRow(row.lineIndex, {
                              newProductName: e.target.value,
                            })
                          }
                          placeholder="Device name"
                          className="rounded-xl bg-black border border-zinc-700 px-3 py-2 text-xs font-semibold text-white"
                        />
                        <select
                          value={row.newProductCategory || 'Phones'}
                          onChange={(e) =>
                            updateRow(row.lineIndex, {
                              newProductCategory: e.target.value,
                            })
                          }
                          className="rounded-xl bg-black border border-zinc-700 px-3 py-2 text-xs font-semibold text-white"
                        >
                          {GADGET_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={row.newPriceNgn ?? 250000}
                          onChange={(e) =>
                            updateRow(row.lineIndex, {
                              newPriceNgn: Number(e.target.value),
                            })
                          }
                          placeholder="Price (₦)"
                          className="rounded-xl bg-black border border-zinc-700 px-3 py-2 text-xs font-semibold text-white"
                        />
                        <input
                          type="number"
                          min={1}
                          value={Math.max(1, row.photoQty || 1)}
                          onChange={(e) =>
                            updateRow(row.lineIndex, {
                              photoQty: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          placeholder="Qty"
                          className="rounded-xl bg-black border border-zinc-700 px-3 py-2 text-xs font-semibold text-white"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
