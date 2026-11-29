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

const DEFAULT_FALLBACK_IMG =
  'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80';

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
    if (!res.ok) {
      console.warn(`⚠️ API ${res.status} on ${url.split('?')[0]} — falling back...`);
      return null;
    }
    return await res.json();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`⚠️ API network/timeout on ${url.split('?')[0]}:`, msg);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPhoneCatalog(query: string): Promise<SearchSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // 0. Local MasterDevice Cache (0ms, $0)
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

  if (results.length >= 4) return results;

  // 1. TechSpecs API (Requires BOTH x-api-id and x-api-key)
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
    if (results.length > 0) return results;
  }

  // 2. Fallback to MobileAPI (Requires ONLY Bearer API Key)
  if (process.env.MOBILEAPI_KEY) {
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
    if (results.length > 0) return results;
  }

  // 3. Final Fallback: Gemini
  results.push({
    source: 'AI_FALLBACK',
    externalId: toSlug(q),
    slug: toSlug(q),
    brand: q.split(' ')[0] || 'Gadget',
    modelName: q,
  });

  return results;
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

  // Attempt 1: TechSpecs Detail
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

  // Attempt 2: MobileAPI Detail
  if (rawColors.length === 0 && process.env.MOBILEAPI_KEY) {
    let mobileId = suggestion.source === 'MOBILEAPI' ? suggestion.externalId : null;

    if (!mobileId) {
      const searchJson = await safeFetchJson(
        `https://api.mobileapi.dev/devices/search/?name=${encodeURIComponent(modelName)}`,
        { Authorization: `Bearer ${process.env.MOBILEAPI_KEY}` }
      );
      const firstHit = (searchJson?.results || searchJson?.devices || [])[0];
      if (firstHit?.id) mobileId = String(firstHit.id);
    }

    if (mobileId) {
      const d = await safeFetchJson(
        `https://api.mobileapi.dev/devices/${mobileId}/`,
        { Authorization: `Bearer ${process.env.MOBILEAPI_KEY}` }
      );

      if (d) {
        specsJson = {
          Chip: d.hardware || d.chipset || 'Standard',
          Display: d.screen_resolution || d.display || 'HD Display',
          Camera: d.camera || 'Pro Camera',
          Battery: d.battery_capacity || 'Standard',
        };

        let cachedThumb = DEFAULT_FALLBACK_IMG;
        if (d.image_url) {
          try {
            cachedThumb = await uploadImageFromUrl(d.image_url, suggestion.slug);
          } catch {
            cachedThumb = d.image_url;
          }
        }

        const colorNames = String(d.colors || 'Black, White')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        rawColors = colorNames.map((name) => ({
          name,
          hex: guessHex(name),
          imageUrl: cachedThumb,
        }));
      }
    }
  }

  // Attempt 3: Gemini Fallback
  if (rawColors.length === 0 && process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Return the official brand, exact model name, 4 core specs, and official factory colorways (with hex codes) for: "${modelName}".`,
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
    } catch (e) {
      console.warn('⚠️ Gemini fallback failed:', e);
    }
  }

  if (!specsJson) {
    specsJson = {
      Chip: 'Standard',
      Display: 'HD Display',
      Camera: 'Pro Camera',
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

function guessHex(colorName: string): string {
  const lower = colorName.toLowerCase();
  if (lower.includes('black') || lower.includes('obsidian') || lower.includes('midnight'))
    return '#18181B';
  if (lower.includes('white') || lower.includes('starlight') || lower.includes('silver'))
    return '#F4F4F5';
  if (lower.includes('gold') || lower.includes('desert') || lower.includes('yellow'))
    return '#D4AF37';
  if (lower.includes('blue') || lower.includes('ultramarine')) return '#2563EB';
  if (lower.includes('green') || lower.includes('teal')) return '#16A34A';
  if (lower.includes('purple') || lower.includes('violet')) return '#7C3AED';
  if (lower.includes('pink') || lower.includes('red')) return '#E11D48';
  return '#A1A1AA';
}
