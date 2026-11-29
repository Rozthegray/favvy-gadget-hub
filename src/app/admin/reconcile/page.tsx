'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { GADGET_CATEGORIES, STORAGE_TIERS } from '@/lib/categories';

interface StagingRow {
  lineIndex: number;
  approved: boolean;
  createNewProduct: boolean;
  newProductName: string;
  newProductBrand: string;
  newProductCategory: string;
  newProductCondition:
    | 'BRAND_NEW'
    | 'OPEN_BOX'
    | 'UK_USED_GRADE_A'
    | 'UK_USED_GRADE_B';
  newStorage: string;
  newColor: string;
  newPriceNgn: number;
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

const CONDITION_OPTIONS = [
  { id: 'UK_USED_GRADE_A', label: 'UK Used (Clean)' },
  { id: 'BRAND_NEW', label: 'Brand New' },
  { id: 'OPEN_BOX', label: 'Open Box' },
] as const;

export default function WeeklyReconcilePage() {
  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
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
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const fd = new FormData();
      fd.append('image', file);

      const res = await fetch('/api/admin/reconcile/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Could not scan image');

      setBatchId(data.batchId);
      setRows(data.rows || []);
      if (!data.rows || data.rows.length === 0) {
        setError('No gadget lines were detected in that photo. Try a clearer shot.');
      }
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
      const payloadRows = rows.map((r) => ({
        ...r,
        matchedProductId: r.createNewProduct ? '' : r.matchedProductId,
        color: r.newColor || r.color,
        unitValueKobo: Math.round((r.newPriceNgn || 0) * 100),
        qtyDelta: r.createNewProduct
          ? Math.max(1, r.photoQty || 1)
          : r.action === 'SALE_WALKIN'
          ? -Math.max(1, r.photoQty || 1)
          : Math.max(1, r.photoQty || 1),
      }));

      const res = await fetch('/api/admin/reconcile/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId, rows: payloadRows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Commit failed');

      setSuccess(
        `Done! ${data.committedCount} device(s) added/synced to live store inventory.`
      );
      setRows([]);
      setBatchId('');
      setPreviewUrl('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const approvedCount = rows.filter((r) => r.approved).length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#B89225]">
              Image-to-Inventory OCR
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-0.5">
              Notebook &amp; List Sync
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              Upload your notebook page or stock sheet—every device is listed
              with full options before saving to your store.
            </p>
          </div>
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:border-black text-xs font-bold px-3.5 py-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Inventory
          </Link>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 p-4 text-sm font-semibold">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-2xl bg-black text-[#F5C518] p-4 text-sm font-bold flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              {success}
            </span>
            <Link href="/shop" className="underline text-xs text-white shrink-0">
              View Store →
            </Link>
          </div>
        )}

        {/* Upload Dropzone */}
        <label className="relative flex flex-col items-center justify-center min-h-[180px] rounded-3xl border-2 border-dashed border-zinc-300 hover:border-[#F5C518] bg-white cursor-pointer overflow-hidden transition shadow-sm">
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-[#B89225] p-6">
              <Sparkles className="w-7 h-7 animate-pulse" />
              <p className="text-sm font-extrabold">
                Reading handwritten devices, prices &amp; quantities...
              </p>
            </div>
          ) : previewUrl ? (
            <div className="w-full p-4 flex flex-col sm:flex-row items-center gap-4">
              <img
                src={previewUrl}
                alt="Uploaded notebook"
                className="h-32 w-auto rounded-xl object-contain border border-zinc-200"
              />
              <div className="text-center sm:text-left space-y-1">
                <p className="text-sm font-extrabold">
                  Notebook Photo Scanned ✓
                </p>
                <p className="text-xs text-zinc-500">
                  Tap here anytime to upload another page.
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-2 p-6">
              <div className="w-12 h-12 mx-auto rounded-full bg-black text-[#F5C518] flex items-center justify-center">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-sm font-extrabold">
                Tap to snap or upload your notebook / stock list
              </p>
              <p className="text-xs text-zinc-500">
                Extracts all devices, prices, colors, storage &amp; quantities
                automatically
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

        {/* Extracted Devices List with Full Editable Options */}
        {rows.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">
                  Detected Devices ({approvedCount} of {rows.length} selected)
                </h2>
                <p className="text-xs text-zinc-500">
                  Adjust any name, category, condition, color, storage, price, or
                  qty below.
                </p>
              </div>
              <button
                type="button"
                disabled={committing || approvedCount === 0}
                onClick={handleCommit}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-40 text-black font-extrabold text-sm px-5 py-3 cursor-pointer transition shadow-sm"
              >
                {committing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving to Store...
                  </>
                ) : (
                  `Save ${approvedCount} Device(s) to Inventory`
                )}
              </button>
            </div>

            <div className="space-y-4">
              {rows.map((row) => (
                <div
                  key={row.lineIndex}
                  className={`rounded-3xl border bg-white p-5 space-y-4 shadow-sm transition ${
                    row.approved
                      ? 'border-black'
                      : 'border-zinc-200 opacity-55'
                  }`}
                >
                  {/* Top Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.approved}
                        onChange={() =>
                          updateRow(row.lineIndex, { approved: !row.approved })
                        }
                        className="accent-black w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                        Line #{row.lineIndex + 1}
                      </span>
                      <span className="text-xs text-zinc-400 italic">
                        &ldquo;{row.rawText}&rdquo;
                      </span>
                    </label>

                    {row.matchedProductId ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow(row.lineIndex, {
                              createNewProduct: false,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                            !row.createNewProduct
                              ? 'bg-black text-[#F5C518]'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          Update Existing ({row.systemStock} in stock)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateRow(row.lineIndex, {
                              createNewProduct: true,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                            row.createNewProduct
                              ? 'bg-black text-[#F5C518]'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          <PlusCircle className="w-3 h-3" />
                          Create New
                        </button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-black text-[#F5C518] px-3 py-1 text-[11px] font-bold">
                        <PlusCircle className="w-3 h-3" />
                        New Product
                      </span>
                    )}
                  </div>

                  {/* Editable Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Device Name
                      </label>
                      <input
                        type="text"
                        value={row.newProductName}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newProductName: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Brand
                      </label>
                      <input
                        type="text"
                        value={row.newProductBrand}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newProductBrand: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Category
                      </label>
                      <select
                        value={row.newProductCategory}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newProductCategory: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold bg-white"
                      >
                        {GADGET_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Condition
                      </label>
                      <select
                        value={row.newProductCondition}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newProductCondition: e.target
                              .value as StagingRow['newProductCondition'],
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold bg-white"
                      >
                        {CONDITION_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Storage
                      </label>
                      <select
                        value={row.newStorage}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newStorage: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold bg-white"
                      >
                        <option value="">None / Std</option>
                        {STORAGE_TIERS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Color
                      </label>
                      <input
                        type="text"
                        value={row.newColor}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newColor: e.target.value,
                          })
                        }
                        placeholder="e.g. Black"
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Price (₦)
                      </label>
                      <input
                        type="number"
                        value={row.newPriceNgn}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            newPriceNgn: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={row.photoQty}
                        onChange={(e) =>
                          updateRow(row.lineIndex, {
                            photoQty: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
