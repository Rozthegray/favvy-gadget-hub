import { NextRequest, NextResponse } from 'next/server';
import { hydrateMasterDevice, SearchSuggestion, OfficialColor } from '@/lib/phone-catalog';
import { uploadImageFromUrl } from '@/lib/cloudinary';
import { prisma } from '@/lib/prisma';

function detectCategoryAndBrand(text: string, fallbackBrand: string): {
  brand: string;
  category: string;
} {
  const q = text.toLowerCase();
  let brand = fallbackBrand || 'Gadget';

  if (/\b(iphone|ipad|macbook|airpods|apple watch|apple)\b/i.test(q)) brand = 'Apple';
  else if (/\b(samsung|galaxy)\b/i.test(q)) brand = 'Samsung';
  else if (/\b(lenovo|legion|y700|thinkpad|ideapad)\b/i.test(q)) brand = 'Lenovo';
  else if (/\b(pixel|google)\b/i.test(q)) brand = 'Google';
  else if (/\b(ps5|playstation|dualsense|sony|wh-1000)\b/i.test(q)) brand = 'Sony';
  else if (/\bdell|xps|latitude|alienware\b/i.test(q)) brand = 'Dell';
  else if (/\bhp|pavilion|elitebook|envy|spectre\b/i.test(q)) brand = 'HP';
  else if (/\basus|rog|zenbook|tuf\b/i.test(q)) brand = 'ASUS';
  else if (/\boneplus\b/i.test(q)) brand = 'OnePlus';
  else if (/\biqoo\b/i.test(q)) brand = 'iQOO';
  else if (/\b(xiaomi|redmi|poco)\b/i.test(q)) {
    brand = /\bpoco\b/i.test(q) ? 'Poco' : /\bredmi\b/i.test(q) ? 'Redmi' : 'Xiaomi';
  } else if (/\binfinix\b/i.test(q)) brand = 'Infinix';
  else if (/\btecno\b/i.test(q)) brand = 'Tecno';
  else if (/\bhuawei\b/i.test(q)) brand = 'Huawei';
  else if (/\boraimo\b/i.test(q)) brand = 'Oraimo';
  else if (/\bhisense\b/i.test(q)) brand = 'Hisense';
  else if (/\blg\b/i.test(q)) brand = 'LG';
  else if (/\btcl\b/i.test(q)) brand = 'TCL';
  else if (/\bskyworth\b/i.test(q)) brand = 'Skyworth';
  else if (/\bacer\b/i.test(q)) brand = 'Acer';
  else if (/\bmsi\b/i.test(q)) brand = 'MSI';

  let category = 'Phones';
  if (/\b(smart tv|oled tv|qled|uhd tv|4k tv|television|hisense|bravia|lg tv|tcl tv|\d{2}\s?(inch|"|in)\s?tv)\b/i.test(q)) {
    category = 'Smart TVs';
  } else if (/\b(ps5|playstation|xbox|console|controller|dualsense|gaming)\b/i.test(q)) {
    category = 'Gaming (PS5)';
  } else if (/\b(macbook|laptop|notebook|thinkpad|ideapad|pavilion|xps|latitude|zenbook|rog)\b/i.test(q)) {
    category = 'Laptops & MacBooks';
  } else if (/\b(ipad|y700|tab|tablet|galaxy tab|surface)\b/i.test(q)) {
    category = 'iPads & Tablets';
  } else if (/\b(watch|ultra 2|series 9|series 10|galaxy watch)\b/i.test(q)) {
    category = 'Apple Watches';
  } else if (/\b(speaker|jbl|flip|charge|partybox)\b/i.test(q)) {
    category = 'Speakers';
  } else if (/\b(oraimo|airpods|freepods|spacebox|powerbank|power bank|headset|headphone|earbud|buds|xm5|xm6|beats|charger)\b/i.test(q)) {
    category = 'Headsets & Audio';
  }

  return { brand, category };
}

function isLowResUrl(url?: string): boolean {
  if (!url) return true;
  if (url.includes('images.unsplash.com')) return true;
  if (/gsmarena\.com\/vv\/bigpic|thumb|small|_s\.|_t\.|150x|200x|250x/i.test(url)) return true;
  return false;
}

async function findHighResDeviceImage(
  modelName: string,
  brand: string,
  category: string
): Promise<string | null> {
  if (process.env.SERPER_API_KEY) {
    try {
      const res = await fetch('https://google.serper.dev/images', {
        method: 'POST',
        headers: {
          'X-API-KEY': process.env.SERPER_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: `${brand} ${modelName} official product render white background high resolution`,
          num: 10,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const candidates = (data?.images || [])
          .filter(
            (img: { imageUrl?: string; imageWidth?: number; imageHeight?: number }) =>
              img.imageUrl &&
              /^https?:\/\//i.test(img.imageUrl) &&
              !/lookaside|fbsbx|tiktok|instagram|encrypted-tbn0/i.test(img.imageUrl) &&
              (img.imageWidth || 800) >= 600 &&
              (img.imageHeight || 800) >= 600
          )
          .sort(
            (
              a: { imageWidth?: number; imageHeight?: number },
              b: { imageWidth?: number; imageHeight?: number }
            ) =>
              (b.imageWidth || 0) * (b.imageHeight || 0) -
              (a.imageWidth || 0) * (a.imageHeight || 0)
          );

        for (const candidate of candidates.slice(0, 3)) {
          try {
            return await uploadImageFromUrl(
              candidate.imageUrl,
              `${brand}-${modelName}-hd`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
            );
          } catch {
            // Try next candidate if host blocks hotlink fetch
          }
        }
      }
    } catch {
      // Fall back to crisp local studio assets
    }
  }

  const q = `${brand} ${modelName} ${category}`.toLowerCase();
  if (q.includes('iphone')) return '/showcase/apple-iphone-18-pro-max.png';
  if (q.includes('samsung') || q.includes('galaxy')) return '/showcase/samsung-s26-ultra.png';
  if (q.includes('pixel')) return '/showcase/google-pixel-11-pro.png';
  if (q.includes('macbook') || q.includes('laptop') || category === 'Laptops & MacBooks') {
    return '/showcase/macbook-pro-m6.png';
  }
  if (q.includes('ps5') || q.includes('playstation') || category === 'Gaming (PS5)') {
    return '/showcase/sony-ps5-pro.png';
  }
  if (q.includes('headset') || q.includes('sony') || category === 'Headsets & Audio') {
    return '/showcase/sony-wh-1000xm6.png';
  }
  return '/showcase/apple-iphone-18-pro-max.png';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawQuery = String(body.rawQuery || body.modelName || '').trim();
    const slug = String(body.slug || rawQuery || 'device')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!rawQuery && !slug) {
      return NextResponse.json({ error: 'Device name is required' }, { status: 400 });
    }

    const suggestion: SearchSuggestion = {
      source: body.source || 'AI_FALLBACK',
      externalId: String(body.externalId || slug),
      slug,
      brand: String(body.brand || rawQuery.split(/\s+/)[0] || 'Gadget'),
      modelName: String(body.modelName || rawQuery),
      thumbnail: body.thumbnail,
    };

    let master = await hydrateMasterDevice(suggestion);
    const detected = detectCategoryAndBrand(
      `${rawQuery} ${master.modelName}`,
      master.brand
    );

    let colors = (master.officialColors as unknown as OfficialColor[]) || [];
    const needsHdImage =
      colors.length === 0 || colors.every((c) => isLowResUrl(c.imageUrl));

    if (needsHdImage) {
      const hdImg = await findHighResDeviceImage(
        master.modelName,
        detected.brand,
        detected.category
      );
      if (hdImg) {
        colors = (
          colors.length > 0
            ? colors
            : [{ name: 'Black', hex: '#18181B', imageUrl: hdImg }]
        ).map((c) => ({
          ...c,
          imageUrl: isLowResUrl(c.imageUrl) ? hdImg : c.imageUrl,
        }));
      }
    }

    master = await prisma.masterDevice.update({
      where: { id: master.id },
      data: {
        brand: detected.brand,
        category: detected.category,
        officialColors: colors as unknown as object,
      },
    });

    const storageMatch = rawQuery.match(/\b(64GB|128GB|256GB|512GB|1TB|2TB)\b/i);
    const colorMatch = rawQuery.match(
      /\b(black|white|silver|gold|titanium|blue|green|pink|purple|grey|gray|graphite|midnight|starlight)\b/i
    );

    return NextResponse.json({
      device: {
        ...master,
        officialColors: colors,
        detectedStorage: storageMatch
          ? storageMatch[1].toUpperCase()
          : detected.category === 'Laptops & MacBooks'
          ? '512GB'
          : '256GB',
        detectedColor: colorMatch
          ? colorMatch[1].charAt(0).toUpperCase() + colorMatch[1].slice(1).toLowerCase()
          : colors[0]?.name || 'Black',
        description: `${master.modelName} (${detected.brand}) — verified hardware with tested battery, display, and full functionality.`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Hydration failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
