import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/Navbar';
import { formatNaira } from '@/lib/format';
import { CheckCircle2, Circle, Truck, MapPin } from 'lucide-react';

export const dynamic = 'force-dynamic';

const STEPS = [
  { key: 'PENDING_PAYMENT', label: 'Order Placed' },
  { key: 'PAID', label: 'Payment Confirmed' },
  { key: 'PROCESSING', label: 'Quality Check & Packing' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: true } } },
  });

  if (!order) notFound();

  const currentIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === order.status)
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="rounded-3xl bg-zinc-950 text-white p-6 sm:p-8 border border-[#F5C518]/40 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#F5C518]">
              Live Order Tracking
            </p>
            <h1 className="text-2xl font-extrabold mt-1">{order.orderNumber}</h1>
            <p className="text-xs text-zinc-400 mt-1">
              {order.customerName} • {order.deliveryState}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-400">Total Paid</p>
            <p className="text-xl font-extrabold text-[#F5C518]">
              {formatNaira(order.totalAmountKobo)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-extrabold">Delivery Timeline</h2>

          <div className="space-y-5">
            {STEPS.map((step, idx) => {
              const completed =
                idx <= currentIdx && order.status !== 'CANCELLED';
              return (
                <div key={step.key} className="flex items-start gap-4">
                  {completed ? (
                    <CheckCircle2 className="w-6 h-6 text-[#D4AF37] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-6 h-6 text-zinc-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        completed ? 'text-zinc-950' : 'text-zinc-400'
                      }`}
                    >
                      {step.label}
                    </p>
                    {idx === 3 && order.trackingNote && (
                      <p className="text-xs text-zinc-600 mt-1 inline-flex items-center gap-1.5 bg-zinc-100 px-2.5 py-1 rounded-lg">
                        <Truck className="w-3.5 h-3.5 text-[#B89225]" />
                        {order.trackingNote}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-zinc-200 pt-5 space-y-2 text-sm">
            <p className="font-bold flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#D4AF37]" />
              Shipping Address
            </p>
            <p className="text-zinc-600">
              {order.deliveryAddress}, {order.deliveryState}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
