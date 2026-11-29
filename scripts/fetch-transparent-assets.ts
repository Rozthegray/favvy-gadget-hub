import 'dotenv/config';
import fs from 'fs';
import path from 'path';

interface AssetTarget {
  filename: string;
  query: string;
}

const DEFAULT_SHOWCASE: AssetTarget[] = [
  { filename: 'apple-iphone-18-pro-max.png', query: 'iPhone 16 Pro Max Desert Titanium official png' },
  { filename: 'samsung-s26-ultra.png', query: 'Samsung Galaxy S25 Ultra official png' },
  { filename: 'macbook-pro-m6.png', query: 'MacBook Pro 14 Space Black official png' },
  { filename: 'sony-ps5-pro.png', query: 'PlayStation 5 Pro console official png' },
  { filename: 'google-pixel-11-pro.png', query: 'Google Pixel 9 Pro official png' },
  { filename: 'meta-smart-glasses.png', query: 'Ray-Ban Meta Smart Glasses Wayfarer png' },
  { filename: 'audio-headset.png', query: 'AirPods Max Midnight official png' },
];

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function isRealTransparentPng(buf: Buffer): boolean {
  if (buf.length < 26) return false;
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return false;
  const colorType = buf[25];
  // 6 = RGBA, 4 = Grayscale+Alpha, 3 = Indexed with tRNS transparency chunk
  return colorType === 6 || colorType === 4 || (colorType === 3 && buf.includes(Buffer.from('tRNS')));
}

async function searchImageUrls(query: string): Promise<string[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey || apiKey.includes('paste-your')) {
    throw new Error('Set your real SERPER_API_KEY in .env first (get one free at serper.dev)');
  }

  const res = await fetch('https://google.serper.dev/images', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: `${query} transparent background`, num: 10 }),
  });

  if (!res.ok) {
    throw new Error(`Serper API error: ${res.status}`);
  }

  const data = await res.json();
  const images = (data.images || []) as Array<{ imageUrl?: string }>;
  return images
    .map((img) => img.imageUrl)
    .filter((u): u is string => Boolean(u && u.startsWith('http')));
}

async function stripWithRemoveBg(imageBuffer: Buffer): Promise<Buffer | null> {
  const key = process.env.REMOVE_BG_API_KEY;
  if (!key) return null;

  const form = new FormData();
  form.append('image_file', new Blob([new Uint8Array(imageBuffer)]), 'device.png');
  form.append('size', 'auto');

  const res = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: { 'X-Api-Key': key },
    body: form,
  });

  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

async function fetchWithTimeout(url: string, ms = 8000): Promise<Buffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function processTarget(target: AssetTarget) {
  const outPath = path.join(process.cwd(), 'public', 'showcase', target.filename);
  console.log(`🔍 Searching: ${target.query}...`);

  const urls = await searchImageUrls(target.query);
  let fallbackBuffer: Buffer | null = null;

  for (const url of urls) {
    const buf = await fetchWithTimeout(url);
    if (!buf) continue;

    if (isRealTransparentPng(buf)) {
      fs.writeFileSync(outPath, buf);
      console.log(`✅ Transparent PNG saved: public/showcase/${target.filename}`);
      return;
    }

    if (!fallbackBuffer) fallbackBuffer = buf;
  }

  if (fallbackBuffer) {
    const stripped = await stripWithRemoveBg(fallbackBuffer);
    if (stripped) {
      fs.writeFileSync(outPath, stripped);
      console.log(`✂️ Background removed & saved: public/showcase/${target.filename}`);
      return;
    }

    fs.writeFileSync(outPath, fallbackBuffer);
    console.log(`⚠️ Saved non-transparent fallback (add REMOVE_BG_API_KEY to auto-strip): public/showcase/${target.filename}`);
    return;
  }

  console.warn(`❌ Could not download any image for ${target.query}`);
}

async function main() {
  const customArg = process.argv.slice(2).join(' ').trim();

  if (customArg) {
    const slug = customArg
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    await processTarget({ filename: `${slug}.png`, query: customArg });
    return;
  }

  for (const target of DEFAULT_SHOWCASE) {
    try {
      await processTarget(target);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed ${target.filename}:`, msg);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
