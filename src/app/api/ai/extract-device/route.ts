import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { GADGET_CATEGORIES } from '@/lib/categories';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

const deviceExtractionJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    slug: { type: 'string' },
    brand: { type: 'string' },
    category: {
      type: 'string',
      enum: [...GADGET_CATEGORIES],
    },
    storage: { type: ['string', 'null'] },
    ram: { type: ['string', 'null'] },
    color: { type: ['string', 'null'] },
    simType: { type: ['string', 'null'] },
    description: { type: 'string' },
    suggestedPriceNgn: { type: 'integer' },
    suggestedCostNgn: { type: 'integer' },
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
  },
  required: [
    'name',
    'slug',
    'brand',
    'category',
    'description',
    'suggestedPriceNgn',
    'suggestedCostNgn',
    'specs',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File | null;
    const conditionHint =
      (formData.get('conditionHint') as string | null) || 'UK_USED_GRADE_A';

    if (!file) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported image type: ${file.type}` },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString('base64');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            mimeType: file.type,
            data: base64Data,
          },
        },
        `You are an expert gadget cataloger for a Nigerian phone & electronics store (GadgetVault NG).
Inspect this device, box, or screen photo and extract accurate catalog data.
Condition context: ${conditionHint}.
Choose the category from: ${GADGET_CATEGORIES.join(', ')}.
If storage, RAM, color, or SIM type are not visible on the device/box, provide the standard default for that exact model or null if uncertain.
Suggest realistic Nigerian Naira (NGN) retail price and cost price estimates in full Naira integers based on the detected model and condition.`,
      ],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: deviceExtractionJsonSchema,
      },
    });

    if (!response.text) {
      return NextResponse.json({ error: 'Empty AI response' }, { status: 500 });
    }

    const extracted = JSON.parse(response.text);
    const sanitizedSlug = String(extracted.slug || extracted.name)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    return NextResponse.json({
      ...extracted,
      slug: sanitizedSlug,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to extract device details';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
