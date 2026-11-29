'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  Check,
  Loader2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { DEVICE_COLOR_PRESETS } from '@/lib/device-presets';

const SIMPLE_COLORS = [
  { name: 'Black', hex: '#18181B' },
  { name: 'White', hex: '#F4F4F5' },
  { name: 'Gold', hex: '#F5C518' },
  { name: 'Titanium', hex: '#A1A1AA' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Pink / Red', hex: '#E11D48' },
];

const SIMPLE_CONDITIONS = [
  { id: 'UK_USED_GRADE_A', label: 'UK Used (Clean)' },
  { id: 'BRAND_NEW', label: 'Brand New (Sealed)' },
  { id: 'OPEN_BOX', label: 'Open Box' },
];

export default function EasyAddProductPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [scanning, setScanning] = useState(false);
  const [posting, setPosting] = useState(false);
  const [createdProduct, setCreatedProduct] = useState<{
    name: string;
    slug: string;
  } | null>(null);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [priceNgn, setPriceNgn] = useState('');
  const [condition, setCondition] = useState('UK_USED_GRADE_A');
  const [selectedColors, setSelectedColors] = useState<string[]>(['Black']);
  const [stockCount, setStockCount] = useState('1');

  const [aiMeta, setAiMeta] = useState({
    slug: '',
    brand: 'Apple',
    category: 'Phones',
    storage: '256GB',
    description: 'Verified original gadget in excellent working condition.',
    specs: {
      Chip: 'Standard',
      Display: 'HD',
      Camera: 'Pro',
      Battery: 'Tested OK',
    } as Record<string, string>,
  });

  const toggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName)
        ? prev.length > 1
          ? prev.filter((c) => c !== colorName)
          : prev
        : [...prev, colorName]
    );
  };

  const applyModelPreset = (modelName: string) => {
    const presetList = DEVICE_COLOR_PRESETS[modelName];
    if (!presetList || presetList.length === 0) return;
    setSelectedColors(presetList.map((c) => c.name));
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    setFile(picked);
    setPreview(URL.createObjectURL(picked));
    setError('');
    setCreatedProduct(null);
    setScanning(true);

    try {
      const fd = new FormData();
      fd.append('image', picked);
      fd.append('conditionHint', condition);

      const res = await fetch('/api/ai/extract-device', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();

      if (res.ok) {
        const detectedName = data.name || '';
        setName(detectedName);
        if (data.suggestedPriceNgn) setPriceNgn(String(data.suggestedPriceNgn));

        const matchedPresetKey = Object.keys(DEVICE_COLOR_PRESETS).find((k) =>
          detectedName.toLowerCase().includes(k.toLowerCase())
        );
        if (matchedPresetKey) {
          setSelectedColors(
            DEVICE_COLOR_PRESETS[matchedPresetKey].map((c) => c.name)
          );
        } else if (data.color) {
          setSelectedColors([data.color]);
        }

        setAiMeta({
          slug: data.slug || '',
          brand: data.brand || 'Apple',
          category: data.category || 'Phones',
          storage: data.storage || '256GB',
          description:
            data.description ||
            'Verified original gadget in excellent working condition.',
          specs:
            data.specs && typeof data.specs === 'object'
              ? data.specs
              : {
                  Chip: 'Standard',
                  Display: 'HD',
                  Camera: 'Pro',
                  Battery: 'Tested OK',
                },
        });
      }
    } catch {
      // Allow manual entry if scan fails
    } finally {
      setScanning(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name || !priceNgn) {
      setError('Please add a photo, device name, and price.');
      return;
    }

    setPosting(true);
    setError('');

    try {
      const cleanSlug =
        aiMeta.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const upFd = new FormData();
      upFd.append('file', file);
      upFd.append('slug', cleanSlug);
      const upRes = await fetch('/api/media/upload', {
        method: 'POST',
        body: upFd,
      });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || 'Photo upload failed');

      const parsedPriceNgn = Number(priceNgn);
      const parsedStock = Math.max(1, Number(stockCount) || 1);

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          slug: cleanSlug,
          brand: aiMeta.brand || 'Apple',
          category: aiMeta.category || 'Phones',
          condition,
          description:
            aiMeta.description ||
            `${name.trim()} in ${selectedColors.join(', ')} (${condition.replace(/_/g, ' ')}).`,
          priceKobo: Math.round(parsedPriceNgn * 100),
          stockCount: parsedStock,
          storage: aiMeta.storage || undefined,
          color: selectedColors.join(', '),
          specs: aiMeta.specs,
          images: [upData.url],
          isFeatured: true,
        }),
      });

      const created = await res.json();
      if (!res.ok) throw new Error(created.error || 'Could not post item');

      setCreatedProduct({
        name: created.product?.name || name.trim(),
        slug: created.product?.slug || cleanSlug,
      });
      setName('');
      setPriceNgn('');
      setStockCount('1');
      setFile(null);
      setPreview('');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not post item';
      setError(message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 p-4 sm:p-8">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#B89225]">
            AI Snap-to-List
          </span>
          <h1 className="text-2xl font-extrabold">Add New Gadget</h1>
          <p className="text-sm text-zinc-500">
            Snap a photo, tap the colors, enter price. We handle the rest.
          </p>
        </div>

        {createdProduct && (
          <div className="rounded-2xl bg-black text-[#F5C518] p-4 text-sm font-bold flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              &ldquo;{createdProduct.name}&rdquo; is now LIVE on the store!
            </span>
            <Link
              href={`/product/${createdProduct.slug}`}
              className="inline-flex items-center gap-1 underline text-xs text-white shrink-0"
            >
              View Item
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 p-4 text-sm font-semibold">
            {error}
          </div>
        )}

        <form
          onSubmit={handlePost}
          className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-6 shadow-sm"
        >
          <div>
            <label className="block text-sm font-extrabold mb-2">
              1. Take or Pick Photo
            </label>
            <label className="relative flex flex-col items-center justify-center h-56 rounded-2xl border-2 border-dashed border-zinc-300 hover:border-[#F5C518] bg-zinc-50 cursor-pointer overflow-hidden transition">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center space-y-2 p-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-black text-[#F5C518] flex items-center justify-center">
                    <Camera className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold">
                    Tap here to snap or upload photo
                  </p>
                </div>
              )}
              {scanning && (
                <div className="absolute inset-0 bg-black/80 text-[#F5C518] flex flex-col items-center justify-center gap-2 text-sm font-bold">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                  Reading gadget details...
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoPick}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-extrabold mb-1.5">
                2. Gadget Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. iPhone 15 Pro Max 256GB"
                className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-extrabold mb-1.5">
                  Price (₦)
                </label>
                <input
                  required
                  type="number"
                  value={priceNgn}
                  onChange={(e) => setPriceNgn(e.target.value)}
                  placeholder="1450000"
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base font-bold"
                />
              </div>
              <div>
                <label className="block text-sm font-extrabold mb-1.5">
                  How Many?
                </label>
                <input
                  type="number"
                  min={1}
                  value={stockCount}
                  onChange={(e) => setStockCount(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base font-bold"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-extrabold mb-2">
              3. Condition
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SIMPLE_CONDITIONS.map((c) => (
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

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-sm font-extrabold">
                4. Available Colors (Tap to select)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(DEVICE_COLOR_PRESETS).map((presetModel) => (
                  <button
                    key={presetModel}
                    type="button"
                    onClick={() => applyModelPreset(presetModel)}
                    className="rounded-full border border-zinc-300 hover:border-black bg-zinc-50 px-2.5 py-1 text-[11px] font-bold text-zinc-800 transition cursor-pointer"
                  >
                    + {presetModel}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {SIMPLE_COLORS.map((c) => {
                const active = selectedColors.includes(c.name);
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => toggleColor(c.name)}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'border-black bg-black text-white'
                        : 'border-zinc-300 bg-white text-zinc-800'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-zinc-300 flex items-center justify-center"
                      style={{ backgroundColor: c.hex }}
                    >
                      {active && <Check className="w-2.5 h-2.5 text-[#F5C518]" />}
                    </span>
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={posting || scanning}
            className="w-full rounded-2xl bg-[#F5C518] hover:bg-[#e5b611] disabled:opacity-50 text-black font-extrabold py-4 text-base flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
          >
            {posting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Posting to Store...
              </>
            ) : (
              'Post to Store Now'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
