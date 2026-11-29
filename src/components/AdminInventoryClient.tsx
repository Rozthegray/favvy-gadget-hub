'use client';

import { useState, useMemo } from 'react';
import { formatNaira, formatCondition } from '@/lib/format';
import { STORAGE_TIERS } from '@/lib/categories';
import {
  Search,
  Minus,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  ScanFace,
  BatteryCharging,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export interface InventoryItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  priceKobo: number;
  stockCount: number;
  soldCount: number;
  batteryHealth: number | null;
  storage: string | null;
  color: string | null;
  simType: string | null;
  faceIdTrueTone: boolean;
  images: string[];
  isActive: boolean;
}

const CONDITIONS = [
  { id: 'BRAND_NEW', label: 'Brand New' },
  { id: 'OPEN_BOX', label: 'Open Box' },
  { id: 'UK_USED_GRADE_A', label: 'UK Used (Grade A)' },
  { id: 'UK_USED_GRADE_B', label: 'UK Used (Grade B)' },
];

const SIM_OPTIONS = [
  '',
  'Physical + eSIM',
  'eSIM Only',
  'Dual Physical SIM',
  'Factory Unlocked',
  'Wi-Fi Only',
];

export function AdminInventoryClient({
  initialItems,
}: {
  initialItems: InventoryItem[];
}) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Edit modal state
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formPriceNgn, setFormPriceNgn] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formColor, setFormColor] = useState('');
  const [formStorage, setFormStorage] = useState('');
  const [formCondition, setFormCondition] = useState('UK_USED_GRADE_A');
  const [formBattery, setFormBattery] = useState('');
  const [formFaceId, setFormFaceId] = useState(true);
  const [formSim, setFormSim] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        (item.color || '').toLowerCase().includes(q) ||
        (item.storage || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter]);

  // Live KPIs
  const totalAvailableUnits = items
    .filter((i) => i.isActive)
    .reduce((sum, i) => sum + i.stockCount, 0);

  const totalInventoryValueKobo = items
    .filter((i) => i.isActive)
    .reduce((sum, i) => sum + i.stockCount * i.priceKobo, 0);

  const totalPaidSoldUnits = items.reduce((sum, i) => sum + i.soldCount, 0);

  const outOrLowStockCount = items.filter(
    (i) => i.isActive && i.stockCount <= 2
  ).length;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleQuickAction = async (
    item: InventoryItem,
    action: 'MARK_PAID_SALE' | 'QUICK_RESTOCK'
  ) => {
    setBusyId(item.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/inventory/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');

      setItems((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                stockCount: data.product.stockCount,
                soldCount:
                  action === 'MARK_PAID_SALE' ? p.soldCount + 1 : p.soldCount,
              }
            : p
        )
      );

      showToast(
        action === 'MARK_PAID_SALE'
          ? `Paid sale logged: -1 from ${item.name}`
          : `Restocked: +1 added to ${item.name}`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setFormName(item.name);
    setFormPriceNgn(String(Math.round(item.priceKobo / 100)));
    setFormStock(String(item.stockCount));
    setFormColor(item.color || '');
    setFormStorage(item.storage || '256GB');
    setFormCondition(item.condition);
    setFormBattery(item.batteryHealth !== null ? String(item.batteryHealth) : '');
    setFormFaceId(item.faceIdTrueTone);
    setFormSim(item.simType || '');
    setFormActive(item.isActive);
    setError('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setError('');

    try {
      const res = await fetch(`/api/admin/inventory/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          priceNgn: Number(formPriceNgn),
          stockCount: Number(formStock),
          color: formColor,
          storage: formStorage,
          condition: formCondition,
          batteryHealth: formBattery === '' ? null : Number(formBattery),
          faceIdTrueTone: formFaceId,
          simType: formSim,
          isActive: formActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save changes');

      setItems((prev) =>
        prev.map((p) =>
          p.id === editing.id
            ? {
                ...p,
                name: data.product.name,
                priceKobo: data.product.priceKobo,
                stockCount: data.product.stockCount,
                color: data.product.color,
                storage: data.product.storage,
                condition: data.product.condition,
                batteryHealth: data.product.batteryHealth,
                faceIdTrueTone: data.product.faceIdTrueTone,
                simType: data.product.simType,
                isActive: data.product.isActive,
              }
            : p
        )
      );

      showToast(`Updated ${data.product.name}`);
      setEditing(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!confirm(`Remove or archive "${item.name}"?`)) return;
    setBusyId(item.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/inventory/${item.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');

      if (data.archived) {
        setItems((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, isActive: false, stockCount: 0 } : p
          )
        );
        showToast(`Archived ${item.name} (linked to past orders)`);
      } else {
        setItems((prev) => prev.filter((p) => p.id !== item.id));
        showToast(`Deleted ${item.name}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Inventory KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Total Units Available</p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {totalAvailableUnits.toLocaleString()} pcs
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Across {items.filter((i) => i.isActive).length} active SKUs
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Total Stock Value</p>
          <p className="text-2xl font-extrabold text-[#F5C518] mt-1">
            {formatNaira(totalInventoryValueKobo)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">Live retail valuation</p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Paid / Sold Deducted</p>
          <p className="text-2xl font-extrabold text-emerald-400 mt-1">
            −{totalPaidSoldUnits.toLocaleString()} pcs
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Web + Walk-In + Swaps
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-950 border border-zinc-900 p-5">
          <p className="text-xs text-zinc-400">Low / Out of Stock</p>
          <p className="text-2xl font-extrabold text-rose-400 mt-1">
            {outOrLowStockCount} SKUs
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">2 units or fewer</p>
        </div>
      </div>

      {/* Feedback Banners */}
      {toast && (
        <div className="rounded-xl bg-[#F5C518]/15 border border-[#F5C518]/40 text-[#F5C518] px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 px-4 py-3 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by device, color, storage, or brand..."
            className="w-full rounded-xl bg-zinc-950 border border-zinc-800 pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-[#F5C518] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-xs font-bold text-white"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'ALL' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Inventory Rows */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="text-center text-xs text-zinc-500 py-12">
            No matching inventory items.
          </p>
        ) : (
          filtered.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${
                  item.isActive
                    ? 'bg-zinc-950 border-zinc-900 hover:border-zinc-700'
                    : 'bg-black border-zinc-900 opacity-50'
                }`}
              >
                {/* Left: Image + Specs & Extra Features */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={item.images[0] || ''}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-white truncate">
                        {item.name}
                      </h3>
                      {!item.isActive && (
                        <span className="rounded-full bg-zinc-800 text-zinc-400 text-[10px] font-bold px-2 py-0.5">
                          Hidden
                        </span>
                      )}
                    </div>

                    {/* Color, Storage, Condition */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 font-semibold text-zinc-200">
                        Color: {item.color || 'Std'}
                      </span>
                      <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 font-semibold text-zinc-200">
                        Storage: {item.storage || 'Std'}
                      </span>
                      <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-400">
                        {formatCondition(item.condition)}
                      </span>
                    </div>

                    {/* Extra Hardware Features: Face ID, Battery Health, SIM */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
                          item.faceIdTrueTone
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        <ScanFace className="w-3 h-3" />
                        {item.faceIdTrueTone ? 'Face ID ✓' : 'No Face ID'}
                      </span>

                      {item.batteryHealth !== null && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
                            item.batteryHealth >= 90
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : item.batteryHealth >= 80
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          <BatteryCharging className="w-3 h-3" />
                          BH {item.batteryHealth}%
                        </span>
                      )}

                      {item.simType && (
                        <span className="rounded-md bg-zinc-900 text-zinc-300 px-2 py-0.5 font-semibold">
                          {item.simType}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Price, Available Stock, Paid Count & Action Buttons */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-sm font-extrabold text-[#F5C518]">
                      {formatNaira(item.priceKobo)}
                    </p>
                    <p className="text-xs font-bold text-white">
                      Available:{' '}
                      <span
                        className={
                          item.stockCount === 0
                            ? 'text-rose-400'
                            : item.stockCount <= 2
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {item.stockCount}
                      </span>
                      <span className="text-zinc-500 font-normal ml-2">
                        ({item.soldCount} paid)
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || item.stockCount <= 0}
                      onClick={() => handleQuickAction(item, 'MARK_PAID_SALE')}
                      title="Deduct 1 unit for a paid item"
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 hover:bg-rose-500 hover:text-white disabled:opacity-35 text-rose-300 text-xs font-extrabold px-3 py-2 transition cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                      1 Paid
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleQuickAction(item, 'QUICK_RESTOCK')}
                      title="Add 1 unit to stock"
                      className="inline-flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-[#F5C518] hover:text-black text-white text-xs font-extrabold px-2.5 py-2 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 hover:border-[#F5C518] text-zinc-200 text-xs font-bold px-3 py-2 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item)}
                      title="Delete or Archive"
                      className="p-2 rounded-xl border border-zinc-800 hover:border-rose-500 text-zinc-500 hover:text-rose-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Item Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-zinc-950 border border-zinc-800 text-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-900 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#F5C518]">
                  Manage Item
                </p>
                <h2 className="text-base font-extrabold truncate max-w-sm">
                  {editing.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1">
                  Product Name
                </label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-semibold text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Selling Price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    value={formPriceNgn}
                    onChange={(e) => setFormPriceNgn(e.target.value)}
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-extrabold text-[#F5C518]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Amount Available (Stock)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-extrabold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Color
                  </label>
                  <input
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    placeholder="e.g. Black Titanium"
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Storage Capacity
                  </label>
                  <select
                    value={formStorage}
                    onChange={(e) => setFormStorage(e.target.value)}
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-semibold text-white"
                  >
                    {STORAGE_TIERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Condition
                  </label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-semibold text-white"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Battery Health % (Optional)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={formBattery}
                    onChange={(e) => setFormBattery(e.target.value)}
                    placeholder="e.g. 94"
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm font-bold text-white"
                  />
                </div>
              </div>

              {/* Extra Features: Face ID / No Face ID & SIM Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Face ID / True Tone
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormFaceId(true)}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        formFaceId
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      Face ID ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormFaceId(false)}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        !formFaceId
                          ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      No Face ID
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    SIM / Network Type
                  </label>
                  <select
                    value={formSim}
                    onChange={(e) => setFormSim(e.target.value)}
                    className="w-full rounded-xl bg-black border border-zinc-800 px-3 py-2.5 text-xs font-semibold text-white"
                  >
                    {SIM_OPTIONS.map((opt) => (
                      <option key={opt || 'none'} value={opt}>
                        {opt || 'Not Specified'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="accent-[#F5C518] w-4 h-4"
                />
                <span className="text-xs font-bold text-zinc-300">
                  Visible on Live Storefront
                </span>
              </label>

              <button
                type="submit"
                disabled={savingEdit}
                className="w-full rounded-2xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-50 text-black font-extrabold py-3.5 text-sm flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {savingEdit ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
