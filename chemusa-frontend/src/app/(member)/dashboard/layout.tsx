import Link from 'next/link';
export default function MemberDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-primary text-white p-6">
        <h2 className="text-xl font-bold mb-8">CHEMUSA Member</h2>
        <nav className="flex flex-col gap-4">
          <Link href="/dashboard" className="hover:text-gray-200">Dashboard</Link>
          <Link href="/dashboard/announcements" className="hover:text-gray-200">Announcements</Link>
          <Link href="/dashboard/events" className="hover:text-gray-200">Events</Link>
          <Link href="/dashboard/finance" className="hover:text-gray-200">Finance Summary</Link>
          <Link href="/dashboard/documents" className="hover:text-gray-200">Documents</Link>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
