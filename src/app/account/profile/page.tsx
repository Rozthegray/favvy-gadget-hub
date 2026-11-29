import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import { ProfileFormClient } from '@/components/ProfileFormClient';

export const dynamic = 'force-dynamic';

export default async function AccountProfilePage() {
  const session = await getServerSession();
  const user = session
    ? await prisma.user.findUnique({ where: { id: session.userId } })
    : null;

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold">Profile Settings</h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Keep your phone number updated so all orders and receipts sync automatically.
        </p>
      </div>

      <ProfileFormClient
        initialName={user.name}
        initialPhone={user.phone || ''}
        email={user.email}
      />
    </div>
  );
}
