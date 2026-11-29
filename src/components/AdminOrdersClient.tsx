'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatNaira } from '@/lib/format';
import { CheckCircle2, Truck, ExternalLink, Loader2 } from 'lucide-react';

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryState: string;
  totalAmountKobo: number;
  paymentMethod: string;
  status: string;
  trackingNote: string | null;
  createdAt: string;
  items: { id: string; quantity: number; product: { name: string } }[];
}

const STATUS_OPTIONS = [
  'PENDING_PAYMENT',
  'AWAITING_TRANSFER_VERIFICATION',
  'PAID',
  'PROCESSING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: AdminOrder[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialOrders.map((o) => [o.id, o.trackingNote || ''])
    )
  );

  const updateOrder = async (
    id: string,
    status: string,
    trackingNote?: string
  ) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, trackingNote }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status: data.order.status,
                  trackingNote: data.order.trackingNote,
                }
              : o
          )
        );
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-10 text-center text-zinc-400">
          No orders yet. Place a test order from /checkout to see it live here.
        </div>
      ) : (
        orders.map((order) => (
          <div
            key={order.id}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-bold text-[#F5C518]">
                  {order.orderNumber}
                </span>
                <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-bold text-zinc-200">
                  {order.paymentMethod.replace(/_/g, ' ')}
                </span>
                <span className="rounded-full bg-[#F5C518]/15 border border-[#F5C518]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#F5C518]">
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>

              <p className="text-sm font-semibold text-white">
                {order.customerName} •{' '}
                <span className="text-zinc-400">{order.customerPhone}</span> •{' '}
                <span className="text-zinc-400">{order.deliveryState}</span>
              </p>

              <p className="text-xs text-zinc-400">
                {order.items
                  .map((i) => `${i.quantity}x ${i.product.name}`)
                  .join(', ')}
              </p>

              <p className="text-base font-extrabold text-white">
                {formatNaira(order.totalAmountKobo)}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                placeholder="Rider name / Waybill #"
                value={notes[order.id] || ''}
                onChange={(e) =>
                  setNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                }
                className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs text-white w-full sm:w-48"
              />

              <select
                value={order.status}
                disabled={savingId === order.id}
                onChange={(e) =>
                  updateOrder(order.id, e.target.value, notes[order.id])
                }
                className="rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs font-semibold text-white"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>

              {order.status === 'AWAITING_TRANSFER_VERIFICATION' && (
                <button
                  type="button"
                  disabled={savingId === order.id}
                  onClick={() =>
                    updateOrder(order.id, 'PAID', notes[order.id])
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5C518] hover:bg-[#e5b611] text-zinc-950 text-xs font-extrabold px-3.5 py-2 cursor-pointer"
                >
                  {savingId === order.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Approve Transfer
                </button>
              )}

              <Link
                href={`/dashboard/orders/${order.id}`}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-700 hover:border-[#F5C518] text-zinc-200 hover:text-[#F5C518] text-xs font-semibold px-3 py-2 transition"
              >
                <Truck className="w-3.5 h-3.5" />
                Track
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
