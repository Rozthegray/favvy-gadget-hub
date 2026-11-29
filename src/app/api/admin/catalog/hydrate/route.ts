import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoogleGenAI } from '@google/genai';
import { GADGET_CATEGORIES } from '@/lib/categories';
import { detectBrandAndCategory } from '@/app/api/admin/catalog/search/route';
import fs from 'fs';
import path from 'path';

function getShowcaseAssets(): string[] {
  const dir = path.join(process.cwd(), 'public', 'showcase');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.(png|webp|jpg|jpeg)$/i.test(f))
    .map((f) => `/showcase/${f}`);
}

function pickBestImage(queryText: string, brand: string, category: string): string {
  const assets = getShowcaseAssets();
  const q = `${queryText} ${brand} ${category}`.toLowerCase();

  if (q.includes('iphone')) {
    const match = assets.find((a) => a.includes('iphone'));
    if (match) return match;
  }
  if (q.includes('samsung') || q.includes('galaxy')) {
    const match = assets.find((a) => a.includes('samsung'));
    if (match) return match;
  }
  if (q.includes('pixel')) {
    const match = assets.find((a) => a.includes('pixel'));
    if (match) return match;
  }
  if (q.includes('macbook') || q.includes('laptop') || category === 'Laptops & MacBooks') {
    const match = assets.find((a) => a.includes('macbook'));
    if (match) return match;
  }
  if (q.includes('ps5') || q.includes('playstation') || category === 'Gaming (PS5)') {
    const match = assets.find((a) => a.includes('ps5'));
    if (match) return match;
  }
  if (q.includes('glasses') || q.includes('meta')) {
    const match = assets.find((a) => a.includes('glasses'));
    if (match) return match;
  }
  if (q.includes('headset') || q.includes('headphone') || q.includes('sony') || category === 'Headsets & Audio') {
    const match = assets.find((a) => a.includes('sony') || a.includes('headset'));
    if (match) return match;
  }

  return assets[0] || '/showcase/apple-iphone-18-pro-max.png';
}

function extractStorageFromText(text: string): string | null {
  const match = text.match(/\b(64GB|128GB|256GB|512GB|1TB|2TB)\b/i);
  return match ? match[1].toUpperCase() : null;
}

function extractColorFromText(text: string): string | null {
  const colors = [
    'Black',
    'White',
    'Silver',
    'Gold',
    'Desert Titanium',
    'Natural Titanium',
    'Blue',
    'Green',
    'Pink',
    'Purple',
    'Titanium',
    'Graphite',
    'Midnight',
    'Starlight',
  ];
  const lower = text.toLowerCase();
  return colors.find((c) => lower.includes(c.toLowerCase())) || null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawQuery = String(body.rawQuery || body.modelName || '').trim();
    const slugInput = String(body.slug || rawQuery || 'device')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!rawQuery && !slugInput) {
      return NextResponse.json({ error: 'Device name is required' }, { status: 400 });
    }

    const detected = detectBrandAndCategory(rawQuery);
    const detectedStorage = extractStorageFromText(rawQuery);
    const detectedColor = extractColorFromText(rawQuery);

    const existingMaster =
      body.source === 'LOCAL_CACHE' && body.externalId
        ? await prisma.masterDevice.findUnique({ where: { id: body.externalId } })
        : await prisma.masterDevice.findFirst({
            where: {
              OR: [
                { slug: slugInput },
                { modelName: { equals: rawQuery, mode: 'insensitive' } },
              ],
            },
          });

    if (existingMaster) {
      const colors = Array.isArray(existingMaster.officialColors)
        ? (existingMaster.officialColors as Array<{
            name: string;
            hex: string;
            imageUrl: string;
          }>)
        : [];
      const fallbackImg = pickBestImage(
        existingMaster.modelName,
        existingMaster.brand,
        existingMaster.category
      );

      const normalizedColors =
        colors.length > 0
          ? colors.map((c) => ({
              name: c.name,
              hex: c.hex || '#18181B',
              imageUrl: c.imageUrl || fallbackImg,
            }))
          : [
              { name: detectedColor || 'Black', hex: '#18181B', imageUrl: fallbackImg },
              { name: 'Silver', hex: '#E4E4E7', imageUrl: fallbackImg },
              { name: 'Gold', hex: '#F5C71A', imageUrl: fallbackImg },
            ];

      return NextResponse.json({
        device: {
          ...existingMaster,
          officialColors: normalizedColors,
          detectedStorage: detectedStorage || '256GB',
          detectedColor: detectedColor || normalizedColors[0]?.name || 'Black',
          description: `${existingMaster.modelName} (${existingMaster.brand}). Verified hardware with quality check and ready stock.`,
        },
      });
    }

    let brand = detected.brand;
    let modelName = rawQuery;
    let category: string = detected.category;
    let storage = detectedStorage || (category === 'Laptops & MacBooks' ? '512GB' : '256GB');
    let color = detectedColor || 'Black';
    let description = `${modelName} (${brand}) — verified device in clean condition with tested battery, display, and full functionality.`;
    let specs: Record<string, string> =
      category === 'Laptops & MacBooks'
        ? {
            Chip: 'High-Performance Processor',
            Display: 'High-Refresh IPS / OLED',
            Memory: '16GB RAM',
            Battery: 'Tested Fast Charge',
          }
        : category === 'iPads & Tablets'
        ? {
            Chip: 'Octa-Core Tablet Processor',
            Display: 'High-Refresh Compact Display',
            Camera: 'Dual Lens System',
            Battery: 'All-Day Battery',
          }
        : {
            Chip: 'Flagship Processor',
            Display: 'AMOLED / OLED Display',
            Camera: 'Pro Multi-Lens System',
            Battery: 'All-Day Fast Charge',
          };

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const resp = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Extract clean product catalog details for this gadget query: "${rawQuery}".
Choose category from: ${GADGET_CATEGORIES.join(', ')}.
Identify the exact brand (e.g. Apple, Samsung, Lenovo, Google, Sony, Dell, HP, ASUS, OnePlus, iQOO, Infinix, Tecno, Xiaomi, etc.).
Return ONLY valid JSON with keys: brand, modelName, category, storage, color, description, specs (object with 4 key-value pairs).`,
          config: { responseMimeType: 'application/json' },
        });

        if (resp.text) {
          const parsed = JSON.parse(resp.text);
          if (parsed.brand) brand = String(parsed.brand);
          if (parsed.modelName) modelName = String(parsed.modelName);
          if (parsed.category && GADGET_CATEGORIES.includes(parsed.category)) {
            category = parsed.category;
          }
          if (!detectedStorage && parsed.storage) storage = String(parsed.storage);
          if (!detectedColor && parsed.color) color = String(parsed.color);
          if (parsed.description) description = String(parsed.description);
          if (parsed.specs && typeof parsed.specs === 'object') {
            const entries = Object.entries(parsed.specs).slice(0, 4);
            if (entries.length > 0) {
              specs = Object.fromEntries(
                entries.map(([k, v]) => [String(k), String(v)])
              );
            }
          }
        }
      } catch {
        // Fallback cleanly to detected values
      }
    }

    const imgUrl = pickBestImage(modelName, brand, category);
    const officialColors = [
      { name: color, hex: '#18181B', imageUrl: imgUrl },
      { name: 'Silver', hex: '#E4E4E7', imageUrl: imgUrl },
      { name: 'Titanium', hex: '#A1A1AA', imageUrl: imgUrl },
      { name: 'Gold', hex: '#F5C71A', imageUrl: imgUrl },
    ];

    const masterSlug = `${modelName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `device-${Date.now().toString().slice(-5)}`;

    const master = await prisma.masterDevice.upsert({
      where: { slug: masterSlug },
      update: {
        brand,
        modelName,
        category,
        specsJson: specs,
        officialColors,
      },
      create: {
        slug: masterSlug,
        brand,
        modelName,
        category,
        specsJson: specs,
        officialColors,
      },
    });

    return NextResponse.json({
      device: {
        ...master,
        officialColors,
        detectedStorage: storage,
        detectedColor: color,
        description,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Hydration failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
