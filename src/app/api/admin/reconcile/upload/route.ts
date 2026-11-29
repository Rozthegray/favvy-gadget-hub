import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoogleGenAI } from '@google/genai';
import { GADGET_CATEGORIES } from '@/lib/categories';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

function detectBrandAndCategory(query: string): { brand: string; category: string } {
  const q = query.toLowerCase();
  let brand = query.trim().split(/\s+/)[0] || 'Gadget';
  brand = brand.charAt(0).toUpperCase() + brand.slice(1);
  if (/\b(iphone|ipad|macbook|airpods|apple watch|apple)\b/i.test(q)) brand = 'Apple';
  else if (/\b(samsung|galaxy)\b/i.test(q)) brand = 'Samsung';
  else if (/\b(lenovo|legion|y700|thinkpad)\b/i.test(q)) brand = 'Lenovo';
  else if (/\b(pixel|google)\b/i.test(q)) brand = 'Google';
  else if (/\b(oraimo)\b/i.test(q)) brand = 'Oraimo';
  else if (/\b(ps5|playstation|sony)\b/i.test(q)) brand = 'Sony';
  else if (/\b(dell|hp|asus|acer|msi)\b/i.test(q)) {
    brand = q.match(/\b(dell|hp|asus|acer|msi)\b/i)![0].toUpperCase();
  }

  let category = 'Phones';
  if (/\b(ps5|playstation|xbox|gaming)\b/i.test(q)) category = 'Gaming (PS5)';
  else if (/\b(macbook|laptop|thinkpad|xps|pavilion)\b/i.test(q)) category = 'Laptops & MacBooks';
  else if (/\b(ipad|tab|tablet|y700)\b/i.test(q)) category = 'iPads & Tablets';
  else if (/\b(watch)\b/i.test(q)) category = 'Apple Watches';
  else if (/\b(tv|oled|qled|uhd|4k)\b/i.test(q)) category = 'Smart TVs';
  else if (/\b(freepod|airpods|earbud|headset|speaker|oraimo)\b/i.test(q)) category = 'Headsets & Audio';
  return { brand, category };
}

const notebookExtractionSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          rawText: { type: 'string' },
          deviceName: { type: 'string' },
          brand: { type: 'string' },
          category: { type: 'string', enum: [...GADGET_CATEGORIES] },
          storage: { type: ['string', 'null'] },
          color: { type: ['string', 'null'] },
          quantity: { type: 'integer' },
          unitPriceNgn: { type: 'integer' },
          action: {
            type: 'string',
            enum: ['RESTOCK', 'SALE_WALKIN', 'SHELF_COUNT'],
          },
        },
        required: [
          'rawText',
          'deviceName',
          'brand',
          'category',
          'quantity',
          'unitPriceNgn',
          'action',
        ],
      },
    },
  },
  required: ['lines'],
};

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is missing in environment variables.' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('image') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Please select or snap a notebook photo.' },
        { status: 400 }
      );
    }

    const mimeType = file.type || 'image/jpeg';
    if (!ALLOWED_TYPES.includes(mimeType) && !mimeType.startsWith('image/')) {
      return NextResponse.json(
        { error: `Unsupported file type: ${mimeType}` },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = buffer.toString('base64');
    const fileHash = `${crypto
      .createHash('sha256')
      .update(buffer)
      .digest('hex')
      .slice(0, 16)}-${Date.now().toString().slice(-6)}`;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        `You are reading a Nigerian gadget shop's handwritten inventory notebook or WhatsApp sales screenshot.
Extract EVERY line item visible in the image.
Pay close attention to shorthand like:
- "Oraimo freepod 4, 3 at 32,000" -> deviceName: "Oraimo FreePods 4", quantity: 3, unitPriceNgn: 32000
- "Iphone 15 pro, 6, 128gb black at 590" or "590,000" -> deviceName: "iPhone 15 Pro", storage: "128GB", color: "Black", quantity: 6, unitPriceNgn: 590000 (in Nigeria, shorthand prices like 590 or 470 for iPhones/Pixels mean 590000 and 470000 Naira).
- If the line is an inventory stock list without "sold", set action to "RESTOCK". If it explicitly says "sold", set action to "SALE_WALKIN".
Choose category from: ${GADGET_CATEGORIES.join(', ')}.`,
      ],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: notebookExtractionSchema,
      },
    });

    if (!response.text) {
      return NextResponse.json(
        { error: 'Could not read lines from this image.' },
        { status: 422 }
      );
    }

    const parsed = JSON.parse(response.text) as {
      lines: Array<{
        rawText: string;
        deviceName: string;
        brand: string;
        category: string;
        storage?: string | null;
        color?: string | null;
        quantity: number;
        unitPriceNgn: number;
        action: 'RESTOCK' | 'SALE_WALKIN' | 'SHELF_COUNT';
      }>;
    };

    const existingProducts = await prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        brand: true,
        category: true,
        stockCount: true,
        priceKobo: true,
        storage: true,
        color: true,
      },
    });

    const rows = (parsed.lines || []).map((line, idx) => {
      const detected = detectBrandAndCategory(line.deviceName);
      const cleanName = line.deviceName.trim();
      const qty = Math.max(1, Number(line.quantity) || 1);
      const priceNgn = Math.max(0, Number(line.unitPriceNgn) || 0);

      const nameTokens = cleanName
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 1);

      const matched = existingProducts.find((p) => {
        const pLower = p.name.toLowerCase();
        const hits = nameTokens.filter((tok) => pLower.includes(tok)).length;
        const storageOk =
          !line.storage ||
          !p.storage ||
          p.storage.toLowerCase() === line.storage.toLowerCase();
        const colorOk =
          !line.color ||
          !p.color ||
          p.color.toLowerCase().includes(line.color.toLowerCase());
        return hits >= Math.min(2, nameTokens.length) && storageOk && colorOk;
      });

      const qtyDelta =
        line.action === 'SALE_WALKIN'
          ? -qty
          : line.action === 'SHELF_COUNT' && matched
          ? qty - matched.stockCount
          : qty;

      return {
        lineIndex: idx,
        approved: true,
        createNewProduct: !matched,
        newProductName: [cleanName, line.storage, line.color]
          .filter(Boolean)
          .join(' '),
        newProductBrand: line.brand || detected.brand,
        newProductCategory: line.category || detected.category,
        newProductCondition: 'UK_USED_GRADE_A' as const,
        newStorage: line.storage || '',
        newColor: line.color || '',
        newPriceNgn:
          priceNgn > 0
            ? priceNgn
            : matched
            ? Math.round(matched.priceKobo / 100)
            : 150000,
        sourceType: line.action === 'SHELF_COUNT' ? 'TALLY' : 'LEDGER',
        action: line.action,
        rawText: line.rawText,
        matchedProductId: matched?.id || '',
        matchedProductName: matched?.name || cleanName,
        color: line.color || '',
        photoQty: qty,
        systemStock: matched ? matched.stockCount : null,
        qtyDelta,
        unitValueKobo:
          priceNgn > 0
            ? priceNgn * 100
            : matched?.priceKobo || 15000000,
        possibleDuplicate: false,
      };
    });

    const batch = await prisma.reconciliationBatch.create({
      data: {
        weekLabel: `Sync ${new Date().toLocaleDateString('en-NG')}`,
        fileHash,
        rawAiExtraction: parsed as unknown as object,
        status: 'PENDING_REVIEW',
      },
    });

    return NextResponse.json({
      batchId: batch.id,
      rows,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to scan notebook image';
    console.error('RECONCILE UPLOAD ERROR:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
