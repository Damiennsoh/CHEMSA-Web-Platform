import Link from 'next/link';
export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-gray-900 text-white p-6">
        <h2 className="text-xl font-bold mb-8">CHEMUSA Admin</h2>
        <nav className="flex flex-col gap-4">
          <Link href="/admin" className="hover:text-gray-200">Overview</Link>
          <Link href="/admin/members" className="hover:text-gray-200">Members</Link>
          <Link href="/admin/announcements" className="hover:text-gray-200">Announcements</Link>
          <Link href="/admin/events" className="hover:text-gray-200">Events</Link>
          <Link href="/admin/finance" className="hover:text-gray-200">Finance Ledger</Link>
          <Link href="/admin/documents" className="hover:text-gray-200">Documents</Link>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
