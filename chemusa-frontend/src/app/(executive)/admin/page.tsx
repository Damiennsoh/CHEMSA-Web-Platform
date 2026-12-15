import { createClient } from '@/lib/supabase/server';
import { formatCents, getFinancialSummary } from '@/lib/data/finance';

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [
    { count: totalMembers, error: membersError },
    { count: pendingApprovals, error: pendingError },
    summary,
  ] = await Promise.all([
    supabase.from('members').select('id', { count: 'exact', head: true }),
    supabase.from('members').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    getFinancialSummary(),
  ]);
  if (membersError) throw membersError;
  if (pendingError) throw pendingError;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Executive Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Total Members</h3>
          <p className="text-2xl font-bold text-gray-900 mt-2">{totalMembers ?? 0}</p>
        </div>
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Pending Approvals</h3>
          <p className="text-2xl font-bold text-yellow-600 mt-2">{pendingApprovals ?? 0}</p>
        </div>
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Total Income</h3>
          <p className="text-2xl font-bold text-green-600 mt-2">{formatCents(summary.total_income)}</p>
        </div>
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Total Expenditure</h3>
          <p className="text-2xl font-bold text-red-600 mt-2">{formatCents(summary.total_expenditure)}</p>
        </div>
      </div>
    </div>
  );
}
