import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import { formatNaira } from '@/lib/format';
import { Receipt } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AccountReceiptsPage() {
  const session = await getServerSession();
  const user = session
    ? await prisma.user.findUnique({ where: { id: session.userId } })
    : null;

  const orders = user
    ? await prisma.order.findMany({
        where: {
          OR: [
            { userId: user.id },
            ...(user.phone ? [{ customerPhone: user.phone }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold">Your Receipts</h2>

      {orders.length === 0 ? (
        <p className="text-sm text-neutral-500">No receipts available yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/account/receipts/${o.id}`}
              className="rounded-2xl bg-neutral-50 hover:bg-neutral-100 p-5 flex items-center justify-between gap-4 transition"
            >
              <div className="space-y-1">
                <p className="font-mono text-sm font-extrabold">{o.orderNumber}</p>
                <p className="text-xs text-neutral-500">
                  {new Date(o.createdAt).toLocaleDateString('en-NG')}
                </p>
                <p className="text-sm font-extrabold text-[#A67C1E]">
                  {formatNaira(o.totalAmountKobo)}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-black text-[#F5C518] flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
