import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import LogoutButton from '@/components/auth/LogoutButton';

const navigation = [
  { label: 'Overview', href: '/admin' },
  { label: 'Members', href: '/admin/members' },
  { label: 'Announcements', href: '/admin/announcements' },
  { label: 'Events', href: '/admin/events' },
  { label: 'Executives', href: '/admin/executives' },
  { label: 'Finance Ledger', href: '/admin/finance' },
  { label: 'Documents', href: '/admin/documents' },
  { label: 'Settings', href: '/admin/settings' },
];

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: member } = await supabase
    .from('members')
    .select('role, status')
    .eq('id', user.id)
    .single();

  const isOfficer = member?.status === 'active' && (member?.role === 'officer' || member?.role === 'admin');
  if (!isOfficer) redirect('/dashboard');

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-gray-900 text-white p-6">
        <div className="flex items-center gap-3 mb-8">
          <Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={48} height={48} className="size-12 rounded-2xl object-cover" />
          <h2 className="text-xl font-bold">CHEMUSA Admin</h2>
        </div>
        <Link href="/dashboard" className="mb-6 inline-block text-sm text-gray-300 hover:text-white">← Back to Dashboard</Link>
        <nav className="flex flex-col gap-4">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-gray-200">{item.label}</Link>
          ))}
        </nav>
        <div className="mt-auto pt-6">
          <LogoutButton className="w-full !bg-red-600 text-sm" />
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
