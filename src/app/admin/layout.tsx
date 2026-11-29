import { getServerSession } from '@/lib/auth';
import { AdminSidebar } from '@/components/AdminSidebar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  return (
    <div className="min-h-screen bg-black text-white">
      <AdminSidebar
        adminName={session?.name || 'Store Admin'}
        adminEmail={session?.email || 'admin@gadgetvault.ng'}
      />

      {/* Main Content Area offset for fixed 256px desktop sidebar */}
      <div className="lg:pl-64 min-h-screen">
        {children}
      </div>
    </div>
  );
}
