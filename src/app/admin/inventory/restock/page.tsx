'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Sparkles,
  Plus,
  Minus,
  Camera,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  PackageCheck,
} from 'lucide-react';
import { GADGET_CATEGORIES, STORAGE_TIERS } from '@/lib/categories';

interface SearchSuggestion {
  source: 'LOCAL_CACHE' | 'AI_FALLBACK';
  externalId: string;
  slug: string;
  brand: string;
  modelName: string;
  thumbnail?: string;
  rawQuery?: string;
}

interface OfficialColor {
  name: string;
  hex: string;
  imageUrl: string;
}

interface MasterDevice {
  id: string;
  slug: string;
  brand: string;
  modelName: string;
  category?: string;
  specsJson?: Record<string, string>;
  officialColors: OfficialColor[];
  detectedStorage?: string;
  detectedColor?: string;
  description?: string;
}

const CONDITION_OPTIONS = [
  { id: 'UK_USED_GRADE_A', label: 'UK Used (Clean)' },
  { id: 'BRAND_NEW', label: 'Brand New' },
  { id: 'OPEN_BOX', label: 'Open Box' },
] as const;

export default function QuickRestockPage() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [hydrating, setHydrating] = useState(false);
  const [device, setDevice] = useState<MasterDevice | null>(null);

  const [brandName, setBrandName] = useState('');
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [specs, setSpecs] = useState<Record<string, string>>({
    Chip: 'Flagship Processor',
    Display: 'Super Retina / OLED',
    Camera: 'Pro Multi-Lens System',
    Battery: 'All-Day Fast Charge',
  });

  const [selectedColors, setSelectedColors] = useState<OfficialColor[]>([]);
  const [customColorName, setCustomColorName] = useState('');
  const [colorQtys, setColorQtys] = useState<Record<string, number>>({});
  const [category, setCategory] = useState<string>('Phones');
  const [storage, setStorage] = useState<string>('256GB');
  const [condition, setCondition] = useState<string>('UK_USED_GRADE_A');
  const [priceNgn, setPriceNgn] = useState('');
  const [batteryHealth, setBatteryHealth] = useState('');

  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || device) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/admin/catalog/search?q=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        setSuggestions(data.results || []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, device]);

  const handleSelectDevice = async (suggestion: SearchSuggestion) => {
    setHydrating(true);
    setError('');
    setSuccessMsg('');
    setSuggestions([]);

    try {
      const res = await fetch('/api/admin/catalog/hydrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...suggestion,
          rawQuery: suggestion.rawQuery || query,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load device');

      const hydrated: MasterDevice = {
        ...data.device,
        officialColors: (data.device.officialColors as OfficialColor[]) || [],
      };

      setDevice(hydrated);
      setBrandName(hydrated.brand || '');
      setProductName(hydrated.modelName);
      setDescription(
        hydrated.description ||
          `${hydrated.modelName} — verified device in clean condition with quality check.`
      );
      if (hydrated.specsJson && typeof hydrated.specsJson === 'object') {
        setSpecs(hydrated.specsJson);
      }
      if (hydrated.category) setCategory(hydrated.category);
      if (hydrated.detectedStorage) setStorage(hydrated.detectedStorage);

      const matchedColor = hydrated.detectedColor
        ? hydrated.officialColors.find(
            (c) => c.name.toLowerCase() === hydrated.detectedColor?.toLowerCase()
          )
        : null;

      const initialColor =
        matchedColor ||
        hydrated.officialColors[0] || {
          name: hydrated.detectedColor || 'Black',
          hex: '#18181B',
          imageUrl: '/showcase/apple-iphone-18-pro-max.png',
        };

      setSelectedColors([initialColor]);
      setColorQtys({ [initialColor.name]: 1 });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Hydration failed');
    } finally {
      setHydrating(false);
    }
  };

  const toggleColorOption = (color: OfficialColor) => {
    const exists = selectedColors.some((c) => c.name === color.name);
    if (exists) {
      setSelectedColors((prev) => prev.filter((c) => c.name !== color.name));
      setColorQtys((prev) => {
        const next = { ...prev };
        delete next[color.name];
        return next;
      });
    } else {
      setSelectedColors((prev) => [...prev, color]);
      setColorQtys((prev) => ({ ...prev, [color.name]: 1 }));
    }
  };

  const handleAddCustomColor = () => {
    const clean = customColorName.trim();
    if (!clean || !device) return;
    if (
      selectedColors.some((c) => c.name.toLowerCase() === clean.toLowerCase())
    ) {
      setCustomColorName('');
      return;
    }
    const newColor: OfficialColor = {
      name: clean,
      hex: '#A1A1AA',
      imageUrl:
        device.officialColors[0]?.imageUrl ||
        '/showcase/apple-iphone-18-pro-max.png',
    };
    setSelectedColors((prev) => [...prev, newColor]);
    setColorQtys((prev) => ({ ...prev, [clean]: 1 }));
    setCustomColorName('');
  };

  const adjustQty = (colorName: string, delta: number) => {
    setColorQtys((prev) => ({
      ...prev,
      [colorName]: Math.max(0, (prev[colorName] || 0) + delta),
    }));
  };

  const handleCustomPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !device) return;

    setUploadingPhoto(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append(
        'slug',
        `${device.slug}-live-${Date.now().toString().slice(-4)}`
      );

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Photo upload failed');
      setCustomPhotoUrl(data.url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const totalUnits = Object.values(colorQtys).reduce((sum, n) => sum + n, 0);
  const previewImage =
    customPhotoUrl ||
    selectedColors[0]?.imageUrl ||
    device?.officialColors[0]?.imageUrl ||
    '/showcase/apple-iphone-18-pro-max.png';

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!device) return;

    if (totalUnits <= 0) {
      setError('Tap + on at least one color to set how many units arrived.');
      return;
    }
    if (!priceNgn || Number(priceNgn) <= 0) {
      setError('Enter the selling price in Naira (₦).');
      return;
    }

    setSaving(true);
    setError('');
    setSuccessMsg('');

    try {
      const colorStocks = selectedColors.map((c) => ({
        colorName: c.name,
        imageUrl: c.imageUrl || previewImage,
        qty: colorQtys[c.name] || 0,
      }));

      const res = await fetch('/api/admin/inventory/bulk-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masterDeviceId: device.id,
          customBrand: brandName.trim() || device.brand,
          customTitle: productName.trim() || device.modelName,
          customDescription: description.trim(),
          customSpecs: specs,
          category,
          condition,
          storage,
          priceNgn: Number(priceNgn),
          batteryHealth: batteryHealth ? Number(batteryHealth) : undefined,
          customPhotoUrl: previewImage,
          colorStocks,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save stock');

      setSuccessMsg(
        `Created & stocked ${totalUnits} unit(s) of ${productName || device.modelName} (${storage}) across ${data.count} color(s)!`
      );

      setDevice(null);
      setQuery('');
      setProductName('');
      setDescription('');
      setPriceNgn('');
      setBatteryHealth('');
      setCustomPhotoUrl('');
      setSelectedColors([]);
      setCustomColorName('');
      setColorQtys({});
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#B89225]">
              Auto-Hydrated Inventory
            </p>
            <h1 className="text-2xl font-extrabold mt-0.5">Quick Restock &amp; Create</h1>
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

        {successMsg && (
          <div className="rounded-2xl bg-black text-[#F5C518] p-4 text-sm font-bold flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              {successMsg}
            </span>
            <Link href="/shop" className="underline text-xs text-white shrink-0">
              View Store →
            </Link>
          </div>
        )}

        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <label className="text-sm font-extrabold">
              1. Type Device, Color &amp; Storage
            </label>
            {device && (
              <button
                type="button"
                onClick={() => {
                  setDevice(null);
                  setQuery('');
                  setSelectedColors([]);
                  setCustomColorName('');
                  setColorQtys({});
                }}
                className="text-xs font-bold text-[#B89225] hover:underline cursor-pointer"
              >
                Change Device
              </button>
            )}
          </div>

          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                disabled={Boolean(device) || hydrating}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim().length >= 2 && !device) {
                    e.preventDefault();
                    handleSelectDevice({
                      source: 'AI_FALLBACK',
                      externalId: `custom-${Date.now()}`,
                      slug: query.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                      brand: 'Apple',
                      modelName: query.trim(),
                      rawQuery: query.trim(),
                    });
                  }
                }}
                placeholder="e.g. Iphone 18 black 128gb, Galaxy S26 Ultra, PS5 Pro..."
                className="w-full rounded-xl border border-zinc-300 pl-10 pr-4 py-3 text-sm font-semibold disabled:bg-zinc-100"
              />
            </div>

            {!device && query.trim().length >= 2 && (
              <button
                type="button"
                disabled={hydrating}
                onClick={() =>
                  handleSelectDevice({
                    source: 'AI_FALLBACK',
                    externalId: `custom-${Date.now()}`,
                    slug: query.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    brand: 'Apple',
                    modelName: query.trim(),
                    rawQuery: query.trim(),
                  })
                }
                className="rounded-xl bg-black text-[#F5C518] text-xs font-extrabold px-4 py-3 shrink-0 hover:bg-zinc-900 transition cursor-pointer"
              >
                Load Device
              </button>
            )}

            {(searching || hydrating) && (
              <Loader2 className="w-4 h-4 text-[#B89225] animate-spin self-center shrink-0" />
            )}
          </div>

          {hydrating && (
            <p className="text-xs font-bold text-[#B89225] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Pulling transparent render, specs, description, color &amp; storage...
            </p>
          )}

          {suggestions.length > 0 && !device && (
            <div className="rounded-2xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden bg-white shadow-lg">
              {suggestions.map((s) => (
                <button
                  key={`${s.source}-${s.slug}`}
                  type="button"
                  onClick={() => handleSelectDevice(s)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 text-left transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {s.thumbnail && (
                      <img
                        src={s.thumbnail}
                        alt={s.modelName}
                        className="w-10 h-10 rounded-lg object-contain bg-white"
                      />
                    )}
                    <div>
                      <p className="text-sm font-bold text-zinc-950">
                        {s.modelName}
                      </p>
                      <p className="text-[11px] text-zinc-500">{s.brand}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-black text-[#F5C518] text-[10px] font-bold px-2.5 py-0.5">
                    {s.source === 'LOCAL_CACHE' ? 'In Vault' : 'Generate'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {device && (
          <form onSubmit={handleSaveStock} className="space-y-6">
            {/* Device Preview Card: Transparent Image, Name, Description & Specs */}
            <div className="rounded-3xl bg-white border border-zinc-200 p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start shadow-sm">
              <div className="md:col-span-5 flex flex-col items-center justify-center bg-white rounded-2xl border border-neutral-100 p-4 min-h-[210px]">
                <img
                  src={previewImage}
                  alt={productName || device.modelName}
                  className="h-56 sm:h-64 w-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.14)]"
                />
                <label className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-300 hover:border-black px-3 py-1.5 text-[11px] font-bold cursor-pointer transition">
                  {uploadingPhoto ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  {customPhotoUrl ? 'Custom Photo Set ✓' : 'Replace Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomPhoto}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="md:col-span-7 space-y-3">
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                      Brand
                    </label>
                    <input
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. Lenovo"
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                      Product Name
                    </label>
                    <input
                      required
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                    />
                  </div>
                </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-500 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2 text-xs font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {Object.entries(specs).map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-zinc-50 p-2">
                      <label className="block text-[10px] font-bold text-zinc-400">
                        {k}
                      </label>
                      <input
                        value={v}
                        onChange={(e) =>
                          setSpecs((prev) => ({ ...prev, [k]: e.target.value }))
                        }
                        className="w-full bg-transparent text-xs font-bold text-zinc-900 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Color & Quantity */}
            <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold">
                  2. Colors &amp; Quantities
                </h2>
                <span className="rounded-full bg-black text-[#F5C518] text-xs font-extrabold px-3 py-1">
                  Total: {totalUnits} pcs
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {device.officialColors.map((c) => {
                  const active = selectedColors.some(
                    (sc) => sc.name === c.name
                  );
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => toggleColorOption(c)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'border-black bg-black text-[#F5C518]'
                          : 'border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-black'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-zinc-300"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customColorName}
                  onChange={(e) => setCustomColorName(e.target.value)}
                  placeholder="Custom color (e.g. Desert Gold)"
                  className="flex-1 rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={handleAddCustomColor}
                  className="rounded-xl bg-zinc-900 text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
                >
                  + Add Color
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {selectedColors.map((c) => {
                  const qty = colorQtys[c.name] || 0;
                  return (
                    <div
                      key={c.name}
                      className="rounded-2xl border border-black bg-black text-white p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={c.imageUrl || previewImage}
                          alt={c.name}
                          className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shrink-0"
                        />
                        <span className="text-xs font-bold truncate">
                          {c.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQty(c.name, -1)}
                          className="w-8 h-8 rounded-lg bg-zinc-800 text-white hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(c.name, 1)}
                          className="w-8 h-8 rounded-lg bg-[#F5C518] hover:bg-[#e5b611] text-black flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category, Storage, Condition & Price */}
            <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-5 shadow-sm">
              <h2 className="text-sm font-extrabold">
                3. Category, Storage, Condition &amp; Price
              </h2>

              <div>
                <p className="text-xs font-bold text-zinc-500 mb-2">Category</p>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-xs font-bold bg-white"
                >
                  {GADGET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-bold text-zinc-500 mb-2">Storage</p>
                <div className="flex flex-wrap gap-2">
                  {STORAGE_TIERS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStorage(st)}
                      className={`rounded-xl px-4 py-2 text-xs font-extrabold border transition cursor-pointer ${
                        storage === st
                          ? 'bg-black text-[#F5C518] border-black'
                          : 'bg-white text-zinc-700 border-zinc-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-zinc-500 mb-2">
                  Condition
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {CONDITION_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCondition(c.id)}
                      className={`rounded-xl py-2.5 px-2 text-xs font-extrabold border transition cursor-pointer ${
                        condition === c.id
                          ? 'bg-black text-[#F5C518] border-black'
                          : 'bg-white text-zinc-700 border-zinc-300'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 mb-1">
                    Selling Price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    value={priceNgn}
                    onChange={(e) => setPriceNgn(e.target.value)}
                    placeholder="1480000"
                    className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 mb-1">
                    Battery Health % (Optional)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={batteryHealth}
                    onChange={(e) => setBatteryHealth(e.target.value)}
                    placeholder="e.g. 96"
                    className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base font-bold"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || totalUnits <= 0}
              className="w-full rounded-2xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-40 text-black font-extrabold py-4 text-base flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating Product &amp; Stock...
                </>
              ) : (
                <>
                  <PackageCheck className="w-5 h-5" />
                  Create New Product ({totalUnits} Unit{totalUnits === 1 ? '' : 's'})
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
