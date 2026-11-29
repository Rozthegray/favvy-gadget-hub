import { prisma } from '@/lib/prisma';
import { uploadImageFromUrl } from '@/lib/cloudinary';
import { GoogleGenAI } from '@google/genai';

export interface OfficialColor {
  name: string;
  hex: string;
  imageUrl: string;
}

export interface SearchSuggestion {
  source: 'LOCAL_CACHE' | 'TECHSPECS' | 'MOBILEAPI' | 'AI_FALLBACK';
  externalId: string;
  slug: string;
  brand: string;
  modelName: string;
  thumbnail?: string;
}

const DEFAULT_FALLBACK_IMG = '/showcase/apple-iphone-18-pro-max.png';

const hydrateJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    brand: { type: 'string' },
    modelName: { type: 'string' },
    specs: {
      type: 'object',
      additionalProperties: false,
      properties: {
        Chip: { type: 'string' },
        Display: { type: 'string' },
        Camera: { type: 'string' },
        Battery: { type: 'string' },
      },
      required: ['Chip', 'Display', 'Camera', 'Battery'],
    },
    colors: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: 'string' },
          hex: { type: 'string' },
        },
        required: ['name', 'hex'],
      },
    },
  },
  required: ['brand', 'modelName', 'specs', 'colors'],
};

function toSlug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function safeFetchJson(url: string, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPhoneCatalog(query: string): Promise<SearchSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // 0. Local MasterDevice Cache (0ms)
  const localHits = await prisma.masterDevice.findMany({
    where: {
      OR: [
        { modelName: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ],
    },
    take: 6,
  });

  const results: SearchSuggestion[] = localHits.map((d) => {
    const colors = (d.officialColors as unknown as OfficialColor[]) || [];
    return {
      source: 'LOCAL_CACHE',
      externalId: d.id,
      slug: d.slug,
      brand: d.brand,
      modelName: d.modelName,
      thumbnail: colors[0]?.imageUrl,
    };
  });

  if (results.length >= 5) return results;

  // 1. TechSpecs API
  if (process.env.TECHSPECS_API_ID && process.env.TECHSPECS_API_KEY) {
    const json = await safeFetchJson(
      `https://api.techspecs.io/v5/products/search?query=${encodeURIComponent(q)}`,
      {
        'x-api-id': process.env.TECHSPECS_API_ID,
        'x-api-key': process.env.TECHSPECS_API_KEY,
        Accept: 'application/json',
      }
    );

    const items = json?.data?.items || json?.data || [];
    for (const item of items.slice(0, 5)) {
      const modelName = item.product?.model || item.model || q;
      const brand = item.product?.brand || item.brand || modelName.split(' ')[0];
      const slug = toSlug(`${brand} ${modelName}`);
      if (!results.some((r) => r.slug === slug)) {
        results.push({
          source: 'TECHSPECS',
          externalId: String(item.product?.id || item.id),
          slug,
          brand,
          modelName,
          thumbnail: item.image?.front || item.thumbnail,
        });
      }
    }
  }

  // 2. MobileAPI
  if (results.length < 3 && process.env.MOBILEAPI_KEY) {
    const json = await safeFetchJson(
      `https://api.mobileapi.dev/devices/search/?name=${encodeURIComponent(q)}`,
      {
        Authorization: `Bearer ${process.env.MOBILEAPI_KEY}`,
        Accept: 'application/json',
      }
    );

    const devices = json?.results || json?.devices || json?.data || [];
    for (const d of devices.slice(0, 5)) {
      const slug = toSlug(d.name);
      if (!results.some((r) => r.slug === slug)) {
        results.push({
          source: 'MOBILEAPI',
          externalId: String(d.id),
          slug,
          brand: d.manufacturer_name || d.brand?.name || d.name.split(' ')[0],
          modelName: d.name,
          thumbnail: d.image_url,
        });
      }
    }
  }

  // 3. Gemini Multi-Category Suggestions (Laptops, Oraimo, Smart TVs, Audio, Consoles)
  if (results.length < 4 && process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const resp = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Suggest up to 5 real, popular commercial product models matching "${q}" across phones, laptops (Dell, HP, MacBook, Lenovo, ASUS, Acer), Oraimo accessories (earbuds, powerbanks, smartwatches, speakers), or Smart TVs (Hisense, LG, Samsung, TCL, Sony).
Return ONLY valid JSON array of objects with keys: "brand" and "modelName".`,
        config: { responseMimeType: 'application/json' },
      });

      if (resp.text) {
        const list = JSON.parse(resp.text);
        if (Array.isArray(list)) {
          for (const item of list.slice(0, 5)) {
            const brand = String(item.brand || q.split(' ')[0] || 'Gadget').trim();
            const modelName = String(item.modelName || '').trim();
            if (!modelName) continue;
            const slug = toSlug(modelName);
            if (!results.some((r) => r.slug === slug)) {
              results.push({
                source: 'AI_FALLBACK',
                externalId: slug,
                slug,
                brand,
                modelName,
              });
            }
          }
        }
      }
    } catch {
      // Fall back cleanly below
    }
  }

  // Always allow direct creation of the exact typed string
  const exactSlug = toSlug(q);
  if (!results.some((r) => r.slug === exactSlug)) {
    results.push({
      source: 'AI_FALLBACK',
      externalId: exactSlug,
      slug: exactSlug,
      brand: q.split(' ')[0] || 'Gadget',
      modelName: q,
    });
  }

  return results.slice(0, 7);
}

export async function hydrateMasterDevice(suggestion: SearchSuggestion) {
  const existing = await prisma.masterDevice.findUnique({
    where: { slug: suggestion.slug },
  });
  if (existing) return existing;

  let specsJson: Record<string, string> | null = null;
  let rawColors: OfficialColor[] = [];
  let brand = suggestion.brand;
  let modelName = suggestion.modelName;

  if (
    suggestion.source === 'TECHSPECS' &&
    process.env.TECHSPECS_API_ID &&
    process.env.TECHSPECS_API_KEY
  ) {
    const json = await safeFetchJson(
      `https://api.techspecs.io/v5/products/${suggestion.externalId}`,
      {
        'x-api-id': process.env.TECHSPECS_API_ID,
        'x-api-key': process.env.TECHSPECS_API_KEY,
        Accept: 'application/json',
      }
    );

    if (json) {
      const d = json.data || json;
      specsJson = {
        Chip: d.inside?.processor?.cpu || d.specs?.chipset || 'Flagship SoC',
        Display: d.display?.size
          ? `${d.display.size} ${d.display.type || ''}`.trim()
          : 'OLED',
        Camera: d.camera?.back_camera?.resolution || 'Pro Camera',
        Battery: d.inside?.battery?.capacity || 'Standard',
      };

      for (const c of d.images_by_color || []) {
        const remoteImg = c.images?.jpg || c.images?.avif || suggestion.thumbnail;
        let cachedUrl = DEFAULT_FALLBACK_IMG;
        if (remoteImg) {
          try {
            cachedUrl = await uploadImageFromUrl(remoteImg, `${suggestion.slug}-${c.color}`);
          } catch {
            cachedUrl = remoteImg;
          }
        }
        rawColors.push({
          name: c.color,
          hex: c.color_hex || '#27272A',
          imageUrl: cachedUrl,
        });
      }
    }
  }

  if (rawColors.length === 0 && process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Return the official brand, exact model name, 4 core specs (use Chip, Display, Camera, Battery keys — for Laptops put Processor/RAM/Storage/Display; for Smart TVs put Resolution/Panel/Smart OS/Ports; for Oraimo/Audio put Driver/Battery/Connectivity/Feature), and official factory colorways (with hex codes) for: "${modelName}".`,
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: hydrateJsonSchema,
        },
      });

      const parsed = JSON.parse(res.text || '{}');
      brand = parsed.brand || brand;
      modelName = parsed.modelName || modelName;
      specsJson = parsed.specs || specsJson;
      rawColors = (parsed.colors || []).map((c: { name: string; hex?: string }) => ({
        name: c.name,
        hex: c.hex || '#18181B',
        imageUrl: suggestion.thumbnail || DEFAULT_FALLBACK_IMG,
      }));
    } catch {
      // Fallback below
    }
  }

  if (!specsJson) {
    specsJson = {
      Chip: 'Standard',
      Display: 'HD Display',
      Camera: 'Pro / Standard',
      Battery: 'Tested OK',
    };
  }
  if (rawColors.length === 0) {
    rawColors = [{ name: 'Black', hex: '#18181B', imageUrl: DEFAULT_FALLBACK_IMG }];
  }

  return prisma.masterDevice.create({
    data: {
      slug: suggestion.slug,
      brand,
      modelName,
      category: 'Phones',
      specsJson,
      officialColors: rawColors as unknown as object,
    },
  });
}
