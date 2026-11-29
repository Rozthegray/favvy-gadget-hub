'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Trash2,
  Pencil,
  Plus,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GADGET_CATEGORIES, STORAGE_TIERS } from '@/lib/categories';
import { formatNaira } from '@/lib/format';

interface StagingRow {
  lineIndex: number;
  approved: boolean;
  showPreview: boolean;
  editingRow: boolean;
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
  { id: 'UK_USED_GRADE_A', label: 'UK Used' },
  { id: 'BRAND_NEW', label: 'Brand New' },
  { id: 'OPEN_BOX', label: 'Open Box' },
] as const;

function guessPreviewAsset(category: string, name: string): string {
  const q = `${category} ${name}`.toLowerCase();
  if (q.includes('laptop') || q.includes('macbook')) {
    return '/showcase/macbook-pro-m6.png';
  }
  if (q.includes('ps5') || q.includes('gaming')) {
    return '/showcase/sony-ps5-pro.png';
  }
  if (q.includes('audio') || q.includes('oraimo') || q.includes('freepod') || q.includes('headset')) {
    return '/showcase/sony-wh-1000xm6.png';
  }
  if (q.includes('samsung') || q.includes('galaxy')) {
    return '/showcase/samsung-s26-ultra.png';
  }
  if (q.includes('pixel')) {
    return '/showcase/google-pixel-11-pro.png';
  }
  return '/showcase/apple-iphone-18-pro-max.png';
}

export default function WeeklyReconcilePage() {
  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [globalShowPreview, setGlobalShowPreview] = useState(false);
  const [quickAddText, setQuickAddText] = useState('');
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
      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.status === 413
            ? "Image file is too large (over 4.5MB). Please crop or compress the photo and retry."
            : `Server returned HTTP ${res.status}. Please refresh and try again.`
        );
      }

      if (!res.ok) throw new Error(data.error || 'Could not scan image');

      const mapped: StagingRow[] = (data.rows || []).map(
        (r: Partial<StagingRow>, idx: number) => ({
          lineIndex: r.lineIndex ?? idx,
          approved: r.approved ?? true,
          showPreview: false,
          editingRow: false,
          createNewProduct: r.createNewProduct ?? !r.matchedProductId,
          newProductName: r.newProductName || r.matchedProductName || r.rawText || '',
          newProductBrand: r.newProductBrand || 'Apple',
          newProductCategory: r.newProductCategory || 'Phones',
          newProductCondition: r.newProductCondition || 'UK_USED_GRADE_A',
          newStorage: r.newStorage || '',
          newColor: r.newColor || r.color || '',
          newPriceNgn: r.newPriceNgn ?? 150000,
          sourceType: r.sourceType || 'LEDGER',
          action: r.action || 'RESTOCK',
          rawText: r.rawText || '',
          matchedProductId: r.matchedProductId || '',
          matchedProductName: r.matchedProductName || '',
          color: r.color || '',
          photoQty: Math.max(1, r.photoQty || 1),
          systemStock: r.systemStock ?? null,
          qtyDelta: r.qtyDelta ?? 1,
          unitValueKobo: r.unitValueKobo ?? 15000000,
          possibleDuplicate: Boolean(r.possibleDuplicate),
        })
      );

      setBatchId(data.batchId || `manual-${Date.now()}`);
      setRows(mapped);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setUploading(false);
    }
  };

  const handleQuickAddLine = () => {
    const clean = quickAddText.trim();
    if (!clean) return;
    const nextIdx =
      rows.length > 0 ? Math.max(...rows.map((r) => r.lineIndex)) + 1 : 0;
    if (!batchId) {
      setBatchId(`manual-${Date.now()}`);
    }
    const newRow: StagingRow = {
      lineIndex: nextIdx,
      approved: true,
      showPreview: globalShowPreview,
      editingRow: true,
      createNewProduct: true,
      newProductName: clean,
      newProductBrand: clean.split(/\s+/)[0] || 'Gadget',
      newProductCategory: 'Phones',
      newProductCondition: 'UK_USED_GRADE_A',
      newStorage: '128GB',
      newColor: 'Black',
      newPriceNgn: 250000,
      sourceType: 'LEDGER',
      action: 'RESTOCK',
      rawText: clean,
      matchedProductId: '',
      matchedProductName: clean,
      color: 'Black',
      photoQty: 1,
      systemStock: null,
      qtyDelta: 1,
      unitValueKobo: 25000000,
      possibleDuplicate: false,
    };
    setRows((prev) => [...prev, newRow]);
    setQuickAddText('');
  };

  const updateRow = (idx: number, patch: Partial<StagingRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.lineIndex === idx ? { ...r, ...patch } : r))
    );
  };

  const deleteRow = (idx: number) => {
    setRows((prev) => prev.filter((r) => r.lineIndex !== idx));
  };

  const toggleAllSelect = (checked: boolean) => {
    setRows((prev) => prev.map((r) => ({ ...r, approved: checked })));
  };

  const toggleAllPreviews = () => {
    const next = !globalShowPreview;
    setGlobalShowPreview(next);
    setRows((prev) => prev.map((r) => ({ ...r, showPreview: next })));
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
        `Done! ${data.committedCount} device(s) saved to live store inventory.`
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

  const approvedRows = rows.filter((r) => r.approved);
  const allSelected = rows.length > 0 && approvedRows.length === rows.length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#B89225]">
              CSV / Ledger Inventory Sheet
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-0.5">
              Notebook Sync
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              Upload your notebook list, toggle row previews (Yes/No), edit any
              cell, select items, delete unwanted lines, and push to inventory.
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

        {/* Top Bar: Upload + Quick Add (Press Enter) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <label className="lg:col-span-7 flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-zinc-300 hover:border-[#F5C518] bg-white px-5 py-4 cursor-pointer transition shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-black text-[#F5C518] flex items-center justify-center shrink-0">
                {uploading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Camera className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">
                  {uploading
                    ? 'Scanning notebook into rows...'
                    : 'Upload Notebook Photo / Stock List'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {previewUrl
                    ? 'Photo loaded — tap to scan another page'
                    : 'Parses handwritten devices, prices & quantities into a CSV grid'}
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-black text-[#F5C518] text-xs font-extrabold px-3.5 py-2 shrink-0">
              {uploading ? 'Reading...' : 'Scan Photo'}
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={uploading}
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <div className="lg:col-span-5 flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
            <input
              type="text"
              value={quickAddText}
              onChange={(e) => setQuickAddText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleQuickAddLine();
                }
              }}
              placeholder="Type a device & press Enter to add row..."
              className="flex-1 text-xs font-semibold focus:outline-none"
            />
            <button
              type="button"
              onClick={handleQuickAddLine}
              className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 text-white text-xs font-bold px-3 py-2 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* CSV / Spreadsheet Table */}
        {rows.length > 0 && (
          <div className="rounded-3xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
            {/* Table Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200 bg-zinc-50/70">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => toggleAllSelect(e.target.checked)}
                    className="accent-black w-4 h-4 cursor-pointer"
                  />
                  Select All ({approvedRows.length}/{rows.length})
                </label>

                <button
                  type="button"
                  onClick={toggleAllPreviews}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:border-black px-3 py-1.5 text-xs font-bold cursor-pointer transition"
                >
                  {globalShowPreview ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      All Previews: Yes
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      All Previews: No
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={committing || approvedRows.length === 0}
                onClick={handleCommit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-40 text-black font-extrabold text-xs sm:text-sm px-5 py-2.5 cursor-pointer transition shadow-sm"
              >
                {committing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Save {approvedRows.length} Selected to Inventory
                  </>
                )}
              </button>
            </div>

            {/* Scrollable CSV Rows */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-100/70 text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
                    <th className="py-3 px-3">Select</th>
                    <th className="py-3 px-3">Preview</th>
                    <th className="py-3 px-3 min-w-[180px]">Device Name</th>
                    <th className="py-3 px-3 min-w-[110px]">Brand</th>
                    <th className="py-3 px-3 min-w-[140px]">Category</th>
                    <th className="py-3 px-3 min-w-[110px]">Condition</th>
                    <th className="py-3 px-3 min-w-[95px]">Storage</th>
                    <th className="py-3 px-3 min-w-[95px]">Color</th>
                    <th className="py-3 px-3 min-w-[115px]">Price (₦)</th>
                    <th className="py-3 px-3 min-w-[75px]">Qty</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((row) => {
                    const isEditable = row.editingRow || row.approved;
                    return (
                      <React.Fragment key={row.lineIndex}>
                        <tr
                          className={`transition ${
                            row.approved
                              ? 'bg-white hover:bg-[#FFFDF5]'
                              : 'bg-zinc-50/70 opacity-60'
                          }`}
                        >
                          {/* Select */}
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={row.approved}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  approved: e.target.checked,
                                })
                              }
                              className="accent-black w-4 h-4 cursor-pointer"
                            />
                          </td>

                          {/* Preview Yes / No */}
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                updateRow(row.lineIndex, {
                                  showPreview: !row.showPreview,
                                })
                              }
                              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border cursor-pointer transition ${
                                row.showPreview
                                  ? 'bg-black text-[#F5C518] border-black'
                                  : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                              }`}
                            >
                              {row.showPreview ? 'Yes' : 'No'}
                            </button>
                          </td>

                          {/* Device Name */}
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={row.newProductName}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newProductName: e.target.value,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  updateRow(row.lineIndex, {
                                    editingRow: false,
                                  });
                                }
                              }}
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2.5 py-1.5 font-bold text-zinc-950"
                            />
                          </td>

                          {/* Brand */}
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={row.newProductBrand}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newProductBrand: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2.5 py-1.5 font-semibold"
                            />
                          </td>

                          {/* Category */}
                          <td className="py-2.5 px-3">
                            <select
                              disabled={!isEditable}
                              value={row.newProductCategory}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newProductCategory: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2 py-1.5 font-semibold"
                            >
                              {GADGET_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Condition */}
                          <td className="py-2.5 px-3">
                            <select
                              disabled={!isEditable}
                              value={row.newProductCondition}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newProductCondition: e.target
                                    .value as StagingRow['newProductCondition'],
                                })
                              }
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2 py-1.5 font-semibold"
                            >
                              {CONDITION_OPTIONS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Storage */}
                          <td className="py-2.5 px-3">
                            <select
                              disabled={!isEditable}
                              value={row.newStorage}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newStorage: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2 py-1.5 font-semibold"
                            >
                              <option value="">Std</option>
                              {STORAGE_TIERS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Color */}
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={row.newColor}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newColor: e.target.value,
                                })
                              }
                              placeholder="Color"
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2.5 py-1.5 font-semibold"
                            />
                          </td>

                          {/* Price */}
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              disabled={!isEditable}
                              value={row.newPriceNgn}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  newPriceNgn: Number(e.target.value),
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  updateRow(row.lineIndex, {
                                    editingRow: false,
                                  });
                                }
                              }}
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2.5 py-1.5 font-extrabold"
                            />
                          </td>

                          {/* Qty */}
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={1}
                              disabled={!isEditable}
                              value={row.photoQty}
                              onChange={(e) =>
                                updateRow(row.lineIndex, {
                                  photoQty: Math.max(
                                    1,
                                    Number(e.target.value) || 1
                                  ),
                                })
                              }
                              className="w-full rounded-lg border border-zinc-200 focus:border-black bg-white px-2 py-1.5 font-extrabold"
                            />
                          </td>

                          {/* Edit & Delete */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title="Edit row"
                                onClick={() =>
                                  updateRow(row.lineIndex, {
                                    approved: true,
                                    editingRow: !row.editingRow,
                                  })
                                }
                                className={`p-1.5 rounded-lg border cursor-pointer transition ${
                                  row.editingRow
                                    ? 'bg-black text-[#F5C518] border-black'
                                    : 'border-zinc-200 text-zinc-700 hover:border-black'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete row"
                                onClick={() => deleteRow(row.lineIndex)}
                                className="p-1.5 rounded-lg border border-zinc-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300 cursor-pointer transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Optional Inline Device Preview Drawer when Preview = Yes */}
                        {row.showPreview && (
                          <tr className="bg-[#FFFDF5]">
                            <td colSpan={11} className="px-4 py-3">
                              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EBD9A8] bg-white p-3">
                                <div className="flex items-center gap-3.5">
                                  <img
                                    src={guessPreviewAsset(
                                      row.newProductCategory,
                                      row.newProductName
                                    )}
                                    alt={row.newProductName}
                                    className="w-14 h-14 rounded-xl object-contain bg-neutral-50 p-1.5 border border-neutral-100"
                                  />
                                  <div className="space-y-0.5">
                                    <p className="text-xs font-extrabold text-zinc-950">
                                      {row.newProductName}{' '}
                                      {row.newStorage ? `• ${row.newStorage}` : ''}{' '}
                                      {row.newColor ? `• ${row.newColor}` : ''}
                                    </p>
                                    <p className="text-[11px] text-zinc-500">
                                      Brand: <b>{row.newProductBrand}</b> •
                                      Category: <b>{row.newProductCategory}</b> •
                                      Source: &ldquo;{row.rawText}&rdquo;
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-extrabold text-[#A67C1E]">
                                    {formatNaira((row.newPriceNgn || 0) * 100)}
                                  </p>
                                  <p className="text-[11px] font-bold text-zinc-600">
                                    Qty: {row.photoQty} pcs
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
