'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { useCartStore } from '@/store/cart';
import { formatNaira } from '@/lib/format';
import {
  Check,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Upload,
  Receipt,
} from 'lucide-react';

type Step = 'CART' | 'SHIPPING' | 'PAYMENT' | 'CONFIRMED';
type PaymentMethodType =
  | 'PAYSTACK'
  | 'MANUAL_TRANSFER'
  | 'WHATSAPP_PAY_ON_DELIVERY';

const DELIVERY_ZONES: Record<string, number> = {
  'Lagos Mainland': 350000,
  'Lagos Island': 500000,
  'Abuja / PH': 850000,
  'Other States': 1000000,
};

export default function CheckoutFlowPage() {
  const { items, updateQty, removeItem, clearCart, totalKobo } = useCartStore();

  const [step, setStep] = useState<Step>('CART');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryState, setDeliveryState] = useState('Lagos Mainland');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodType>('PAYSTACK');

  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptPreview, setReceiptPreview] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<{
    id: string;
    orderNumber: string;
    totalAmountKobo: number;
    paymentMethod: string;
    transferProofUrl?: string | null;
  } | null>(null);

  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const subtotal = totalKobo();
  const deliveryFee = DELIVERY_ZONES[deliveryState] ?? 500000;
  const grandTotal = subtotal + (items.length > 0 ? deliveryFee : 0);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingReceipt(true);
    setError('');
    setReceiptPreview(URL.createObjectURL(file));

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('slug', `transfer-receipt-${Date.now().toString().slice(-6)}`);

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Could not upload payment receipt');
      }
      setReceiptUrl(data.url);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Receipt upload failed'
      );
      setReceiptUrl('');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSubmitOrder = async () => {
    if (items.length === 0) return;

    if (paymentMethod === 'MANUAL_TRANSFER') {
      if (uploadingReceipt) {
        setError('Please wait for your payment receipt upload to finish.');
        return;
      }
      if (!receiptUrl) {
        setError('Please attach your bank transfer receipt screenshot first.');
        return;
      }
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          customerName,
          customerPhone,
          customerEmail: customerEmail || 'guest@favvygadgets.ng',
          deliveryState,
          deliveryAddress,
          paymentMethod,
          transferProofUrl:
            paymentMethod === 'MANUAL_TRANSFER' ? receiptUrl : undefined,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order failed');
      }

      clearCart();

      if (paymentMethod === 'PAYSTACK' && data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }

      setPlacedOrder({
        id: data.order.id,
        orderNumber: data.order.orderNumber,
        totalAmountKobo: data.order.totalAmountKobo,
        paymentMethod: data.order.paymentMethod,
        transferProofUrl: data.order.transferProofUrl,
      });
      setStep('CONFIRMED');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Checkout error';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex =
    step === 'CART' ? 0 : step === 'SHIPPING' ? 1 : step === 'PAYMENT' ? 2 : 3;

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between text-xs mb-6 bg-neutral-50 border border-neutral-200 rounded-2xl px-4 py-3">
          {['1. Cart', '2. Shipping', '3. Payment', '4. Confirmed'].map(
            (label, idx) => (
              <span
                key={label}
                className={`font-bold ${
                  idx <= stepIndex ? 'text-[#0D0E11]' : 'text-neutral-400'
                }`}
              >
                {label}
              </span>
            )
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold p-3">
            {error}
          </div>
        )}

        {step === 'CONFIRMED' && placedOrder ? (
          <div className="rounded-3xl border border-[#EBD9A8] bg-white p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-full bg-black border-2 border-[#D4AF37] text-[#D4AF37] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold">Order Placed Successfully!</h1>
            <p className="text-xs text-neutral-600 max-w-md mx-auto">
              Order{' '}
              <span className="font-bold text-[#0D0E11]">
                {placedOrder.orderNumber}
              </span>{' '}
              for{' '}
              <span className="font-bold text-[#0D0E11]">
                {formatNaira(placedOrder.totalAmountKobo)}
              </span>{' '}
              {placedOrder.paymentMethod === 'MANUAL_TRANSFER'
                ? 'has been submitted with your transfer receipt for verification.'
                : 'is locked and confirmed.'}
            </p>

            {placedOrder.transferProofUrl && (
              <div className="pt-2 flex flex-col items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  <Receipt className="w-3.5 h-3.5" />
                  Payment Receipt Attached
                </span>
                <img
                  src={placedOrder.transferProofUrl}
                  alt="Transfer Receipt"
                  className="max-h-48 rounded-2xl border border-neutral-200 object-contain"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={`/dashboard/orders/${placedOrder.id}`}
                className="gold-pill-btn px-5 py-2.5 rounded-full text-xs font-bold"
              >
                Track Your Order
              </Link>
              <Link
                href="/account/orders"
                className="px-5 py-2.5 rounded-full bg-[#0A0A0A] text-white text-xs font-bold"
              >
                My Orders &amp; Receipts
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-full bg-neutral-100 text-[#0D0E11] text-xs font-bold"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : step === 'CART' ? (
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 space-y-5">
            <h1 className="text-lg font-extrabold">
              Your Cart ({items.reduce((s, i) => s + i.quantity, 0)})
            </h1>

            {items.length === 0 ? (
              <p className="text-xs text-neutral-500">
                Your cart is empty.{' '}
                <Link href="/" className="underline font-semibold text-[#0D0E11]">
                  Browse devices
                </Link>
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image || ''}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-contain product-stage-bg p-1"
                      />
                      <div>
                        <p className="text-xs font-bold">{item.name}</p>
                        <p className="text-xs font-extrabold text-[#A67C1E]">
                          {formatNaira(item.priceKobo)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateQty(item.productId, item.quantity - 1)
                        }
                        className="w-6 h-6 rounded-full border border-neutral-300 text-xs font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQty(item.productId, item.quantity + 1)
                        }
                        className="w-6 h-6 rounded-full border border-neutral-300 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="text-[11px] text-neutral-400 hover:text-rose-600 ml-1 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-neutral-100 pt-4 flex items-center justify-between text-sm font-extrabold">
              <span>Subtotal</span>
              <span>{formatNaira(subtotal)}</span>
            </div>

            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => setStep('SHIPPING')}
              className="w-full py-3 rounded-full gold-pill-btn disabled:opacity-40 text-xs font-bold cursor-pointer"
            >
              Proceed to Checkout →
            </button>
          </div>
        ) : step === 'SHIPPING' ? (
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 space-y-4">
            <h1 className="text-lg font-extrabold">Shipping Address</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs"
              />
              <input
                required
                placeholder="Phone Number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs"
              />
              <select
                value={deliveryState}
                onChange={(e) => setDeliveryState(e.target.value)}
                className="rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs font-semibold"
              >
                {Object.entries(DELIVERY_ZONES).map(([zone, fee]) => (
                  <option key={zone} value={zone}>
                    {zone} ({formatNaira(fee)})
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              placeholder="Street Address & Landmark"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs"
            />
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('CART')}
                className="px-4 py-2.5 rounded-full border border-neutral-300 text-xs font-bold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!customerName || !customerPhone || !deliveryAddress) {
                    setError('Please complete name, phone, and address.');
                    return;
                  }
                  setError('');
                  setStep('PAYMENT');
                }}
                className="flex-1 py-2.5 rounded-full gold-pill-btn text-xs font-bold cursor-pointer"
              >
                Continue to Payment →
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 space-y-4">
            <h1 className="text-lg font-extrabold">Payment Method</h1>
            {(
              [
                {
                  id: 'PAYSTACK',
                  label: 'Paystack Instant (Card / Bank / USSD)',
                },
                {
                  id: 'MANUAL_TRANSFER',
                  label: 'Direct Bank Transfer (Upload Receipt)',
                },
                {
                  id: 'WHATSAPP_PAY_ON_DELIVERY',
                  label: 'Pay on Delivery / WhatsApp Confirm',
                },
              ] as const
            ).map((opt) => {
              const active = paymentMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`w-full flex items-center justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-2 border-[#D4AF37] bg-[#FBF8EE]'
                      : 'border-neutral-200'
                  }`}
                >
                  <span className="text-xs font-bold text-[#0D0E11]">
                    {opt.label}
                  </span>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-black text-[#D4AF37] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}

            {paymentMethod === 'MANUAL_TRANSFER' && (
              <div className="rounded-2xl border border-[#EBD9A8] bg-[#FFFDF7] p-4 space-y-3">
                <div className="text-xs space-y-1">
                  <p className="font-extrabold text-[#0D0E11]">
                    Manual Transfer Details
                  </p>
                  <p className="text-neutral-600">
                    Transfer{' '}
                    <b className="text-[#0D0E11]">{formatNaira(grandTotal)}</b>{' '}
                    to your store bank account, then attach your transfer
                    receipt screenshot below.
                  </p>
                </div>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 bg-white p-3 cursor-pointer hover:border-black transition">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {uploadingReceipt ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#A67C1E] shrink-0" />
                    ) : (
                      <Upload className="w-4 h-4 text-[#A67C1E] shrink-0" />
                    )}
                    <span className="text-xs font-bold truncate">
                      {uploadingReceipt
                        ? 'Uploading receipt...'
                        : receiptUrl
                        ? 'Transfer Receipt Attached ✓'
                        : 'Tap to attach transfer receipt image'}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[#A67C1E] shrink-0">
                    {receiptUrl ? 'Change' : 'Browse'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptUpload}
                    className="hidden"
                  />
                </label>

                {receiptPreview && (
                  <img
                    src={receiptPreview}
                    alt="Receipt Preview"
                    className="max-h-36 rounded-xl border border-neutral-200 object-contain bg-white p-1"
                  />
                )}
              </div>
            )}

            <div className="rounded-2xl bg-black text-white p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span>{formatNaira(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Shipping ({deliveryState})</span>
                <span>{formatNaira(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#D4AF37] pt-1.5 border-t border-neutral-800">
                <span>Total</span>
                <span>{formatNaira(grandTotal)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('SHIPPING')}
                className="px-4 py-2.5 rounded-full border border-neutral-300 text-xs font-bold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                disabled={submitting || uploadingReceipt}
                onClick={handleSubmitOrder}
                className="flex-1 py-3 rounded-full gold-pill-btn disabled:opacity-40 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    {paymentMethod === 'MANUAL_TRANSFER'
                      ? 'Submit Order & Receipt'
                      : 'Confirm Payment'}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
