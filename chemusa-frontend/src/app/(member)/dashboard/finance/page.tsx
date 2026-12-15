import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getFinancialSummary, getTransactions, getDuesPeriods, formatCents } from '@/lib/data/finance';

export default async function MemberFinancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: member } = await supabase
    .from('members')
    .select('role, status')
    .eq('id', user.id)
    .single();
  const isOfficer = member?.status === 'active' && (member.role === 'officer' || member.role === 'admin');

  const [summary, myTransactions, periods] = await Promise.all([
    isOfficer ? getFinancialSummary() : Promise.resolve(null),
    getTransactions(user.id),
    getDuesPeriods(),
  ]);

  const myPayments = myTransactions.filter((t) => t.type === 'income');
  const myTotalPaid = myPayments.reduce((s, t) => s + Number(t.amount), 0);

  const today = new Date().toISOString().split('T')[0];
  const duesPaidByPeriod = new Map<string, { amount: number; date: string }>();
  for (const t of myPayments) {
    if (t.dues_period_id && t.type === 'income') {
      const existing = duesPaidByPeriod.get(t.dues_period_id);
      const amt = Number(t.amount);
      const date = String(t.transaction_date);
      if (existing) {
        existing.amount += amt;
        if (date > existing.date) existing.date = date;
      } else {
        duesPaidByPeriod.set(t.dues_period_id, { amount: amt, date });
      }
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Finance</h1>
      <p className="text-sm text-gray-500 mb-6">
        {isOfficer
          ? 'Your membership dues status and a read-only view of CHEMUSA finances.'
          : 'Your membership dues status and contributions recorded against your name.'}
      </p>

      {isOfficer && (
        <>
          <h2 className="text-lg font-semibold mb-1 mt-8">Association Overview</h2>
          <p className="text-sm text-gray-500 mb-3">Overall CHEMUSA finances — totals only, individual transactions are private to officers.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 max-w-2xl">
            <div className="bg-white p-5 rounded-lg shadow border">
              <p className="text-sm text-gray-500">Association Income</p>
              <p className="text-2xl font-bold text-green-600">{formatCents(Number(summary?.total_income ?? 0))}</p>
            </div>
            <div className="bg-white p-5 rounded-lg shadow border">
              <p className="text-sm text-gray-500">Association Expenditure</p>
              <p className="text-2xl font-bold text-red-600">{formatCents(Number(summary?.total_expenditure ?? 0))}</p>
            </div>
            <div className="bg-white p-5 rounded-lg shadow border">
              <p className="text-sm text-gray-500">Association Balance</p>
              <p className="text-2xl font-bold">{formatCents(Number(summary?.current_balance ?? 0))}</p>
            </div>
          </div>
        </>
      )}

      <h2 className="text-lg font-semibold mb-1">My Contributions</h2>
      <p className="text-sm text-gray-500 mb-3">What you have personally paid toward CHEMUSA.</p>
      <div className="bg-white rounded-lg shadow border p-5 mb-8 max-w-3xl flex flex-wrap items-center gap-6">
        <div>
          <p className="text-sm text-gray-500">Total you have paid</p>
          <p className="text-3xl font-bold text-[#075c4d]">{formatCents(myTotalPaid)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Payments recorded</p>
          <p className="text-3xl font-bold">{myPayments.length}</p>
        </div>
      </div>

      <h2 className="text-lg font-semibold mb-1">My Dues</h2>
      <p className="text-sm text-gray-500 mb-3">Your payment status for each dues period.</p>
      <div className="bg-white rounded-lg shadow border overflow-x-auto mb-8 max-w-3xl">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Period</th>
              <th className="p-3">Type</th>
              <th className="p-3">Amount Due</th>
              <th className="p-3">Due Date</th>
              <th className="p-3">Status</th>
              <th className="p-3">Paid</th>
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => {
              const paid = duesPaidByPeriod.get(p.id);
              const expected = Number(p.amount);
              const paidAmount = paid ? paid.amount : 0;
              const remaining = Math.max(expected - paidAmount, 0);
              const isFullyPaid = paidAmount >= expected && expected > 0;
              const isPartial = paidAmount > 0 && !isFullyPaid;
              const missed = !paid && p.due_date && p.due_date < today;
              return (
                <tr key={p.id} className="border-b">
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 capitalize">{p.period_type}</td>
                  <td className="p-3">{formatCents(expected)}</td>
                  <td className="p-3">{p.due_date ?? '—'}</td>
                  <td className="p-3">
                    {isFullyPaid ? (
                      <span className="px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-800">Paid</span>
                    ) : isPartial ? (
                      <span className="px-2 py-1 rounded text-xs font-bold bg-blue-100 text-blue-800">Partially Paid</span>
                    ) : missed ? (
                      <span className="px-2 py-1 rounded text-xs font-bold bg-red-100 text-red-800">Missed</span>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-bold bg-amber-100 text-amber-800">Pending</span>
                    )}
                  </td>
                  <td className="p-3 text-gray-600">
                    {paidAmount > 0 ? (
                      <span>
                        {formatCents(paidAmount)} of {formatCents(expected)} paid
                        {isPartial && <span className="text-red-600"> — {formatCents(remaining)} remaining</span>}
                        <span className="block text-xs text-gray-400">latest: {paid!.date}</span>
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
            {periods.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">No dues periods have been set up yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="text-lg font-semibold mb-1">My Transactions</h2>
      <p className="text-sm text-gray-500 mb-3">Payments recorded against your membership.</p>
      <div className="bg-white rounded-lg shadow border overflow-x-auto max-w-3xl">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Date</th>
              <th className="p-3">Category</th>
              <th className="p-3">Description</th>
              <th className="p-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {myPayments.map((t) => (
              <tr key={t.id} className="border-b">
                <td className="p-3">{t.transaction_date}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3">{t.description}</td>
                <td className={`p-3 text-right ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
              </tr>
            ))}
            {myPayments.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-gray-500">No transactions recorded for you yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
