import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getFinancialSummary, getTransactions, formatCents } from '@/lib/data/finance';

export default async function MemberFinancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [summary, myTransactions] = await Promise.all([
    getFinancialSummary(),
    getTransactions(user.id),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Finance Summary</h1>
      <p className="text-sm text-gray-500 mb-6">Read-only overview of CHEMUSA finances.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 max-w-2xl">
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Total Income</p>
          <p className="text-2xl font-bold text-green-600">{formatCents(Number(summary?.total_income ?? 0))}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Total Expenditure</p>
          <p className="text-2xl font-bold text-red-600">{formatCents(Number(summary?.total_expenditure ?? 0))}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Current Balance</p>
          <p className="text-2xl font-bold">{formatCents(Number(summary?.current_balance ?? 0))}</p>
        </div>
      </div>

      <h2 className="text-lg font-semibold mb-1">My Transactions</h2>
      <p className="text-sm text-gray-500 mb-3">Payments recorded against your membership (e.g. dues).</p>
      <div className="bg-white rounded-lg shadow border overflow-x-auto">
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
            {myTransactions.map((t: any) => (
              <tr key={t.id} className="border-b">
                <td className="p-3">{t.transaction_date}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3">{t.description}</td>
                <td className={`p-3 text-right ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
              </tr>
            ))}
            {myTransactions.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-gray-500">No transactions recorded for you yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
