import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GADGET_CATEGORIES } from '@/lib/categories';
import { z } from 'zod';

const CreateProductSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  brand: z.string().min(1),
  category: z.enum(GADGET_CATEGORIES),
  condition: z.enum([
    'BRAND_NEW',
    'OPEN_BOX',
    'UK_USED_GRADE_A',
    'UK_USED_GRADE_B',
  ]),
  description: z.string().min(5),
  priceKobo: z.number().int().positive(),
  costPriceKobo: z.number().int().nonnegative().optional(),
  stockCount: z.number().int().nonnegative().default(1),
  batteryHealth: z.number().int().min(0).max(100).optional(),
  storage: z.string().optional(),
  ram: z.string().optional(),
  color: z.string().optional(),
  simType: z.string().optional(),
  faceIdTrueTone: z.boolean().default(true),
  imeiLast4: z.string().max(4).optional(),
  specs: z.record(z.string(), z.string()),
  images: z.array(z.string().url()).min(1),
  isFeatured: z.boolean().default(false),
});

export async function GET() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = data.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const uniqueSlug = `${baseSlug || 'device'}-${Date.now().toString().slice(-4)}`;

    const product = await prisma.product.create({
      data: {
        ...data,
        slug: uniqueSlug,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to create product';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
