import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const compareJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    winnerName: { type: 'string' },
    verdict: { type: 'string' },
    keyTradeoffs: {
      type: 'array',
      items: { type: 'string' },
    },
    bestForDeviceA: { type: 'string' },
    bestForDeviceB: { type: 'string' },
  },
  required: [
    'winnerName',
    'verdict',
    'keyTradeoffs',
    'bestForDeviceA',
    'bestForDeviceB',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const { slug1, slug2 } = await req.json();
    if (!slug1 || !slug2 || slug1 === slug2) {
      return NextResponse.json(
        { error: 'Select two different devices' },
        { status: 400 }
      );
    }

    const [p1, p2] = await Promise.all([
      prisma.product.findUnique({
        where: { slug: slug1 },
        include: { masterDevice: true },
      }),
      prisma.product.findUnique({
        where: { slug: slug2 },
        include: { masterDevice: true },
      }),
    ]);

    if (!p1 || !p2) {
      return NextResponse.json(
        { error: 'One or both devices not found' },
        { status: 404 }
      );
    }

    const sorted = [p1, p2].sort((a, b) => a.slug.localeCompare(b.slug));
    const pairKey = `${sorted[0].slug}::${sorted[1].slug}`;
    const priceHash = crypto
      .createHash('md5')
      .update(
        JSON.stringify(
          sorted.map((p) => ({
            p: p.priceKobo,
            s: p.masterDevice?.specsJson || p.specs,
            c: p.condition,
          }))
        )
      )
      .digest('hex');

    const cached = await prisma.comparisonCache.findUnique({
      where: { pairKey },
    });
    if (cached && cached.priceHash === priceHash) {
      return NextResponse.json({ summary: cached.summaryJson, cached: true });
    }

    const prompt = `Compare these two devices strictly using the provided verified specs and Nigerian Naira prices. Do not invent specs.
Device A: ${sorted[0].name} | Condition: ${sorted[0].condition} | Price: ₦${Math.round(sorted[0].priceKobo / 100).toLocaleString()} | Specs: ${JSON.stringify(sorted[0].masterDevice?.specsJson || sorted[0].specs)}
Device B: ${sorted[1].name} | Condition: ${sorted[1].condition} | Price: ₦${Math.round(sorted[1].priceKobo / 100).toLocaleString()} | Specs: ${JSON.stringify(sorted[1].masterDevice?.specsJson || sorted[1].specs)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: compareJsonSchema,
      },
    });

    const summary = JSON.parse(response.text || '{}');

    await prisma.comparisonCache.upsert({
      where: { pairKey },
      update: { priceHash, summaryJson: summary },
      create: { pairKey, priceHash, summaryJson: summary },
    });

    return NextResponse.json({ summary, cached: false });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Comparison failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
