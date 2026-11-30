import { createClient } from '@/lib/supabase/server';

function formatCents(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

export default async function MemberFinancePage() {
  const supabase = await createClient();
  const { data: transactions } = await supabase
    .from('transactions')
    .select('type, amount, transaction_date')
    .order('transaction_date', { ascending: false });

  const rows = transactions ?? [];
  const income = rows.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenditure = rows.filter((t) => t.type === 'expenditure').reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Finance Summary</h1>
      <p className="text-sm text-gray-500 mb-6">Read-only overview of CHEMUSA finances.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 max-w-2xl">
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Total Income</p>
          <p className="text-2xl font-bold text-green-600">{formatCents(income)}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Total Expenditure</p>
          <p className="text-2xl font-bold text-red-600">{formatCents(expenditure)}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border">
          <p className="text-sm text-gray-500">Current Balance</p>
          <p className="text-2xl font-bold">{formatCents(income - expenditure)}</p>
        </div>
      </div>

      <h2 className="text-lg font-semibold mb-3">Recent Transactions</h2>
      <div className="bg-white rounded-lg shadow border overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Date</th>
              <th className="p-3">Type</th>
              <th className="p-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 15).map((t, i) => (
              <tr key={i} className="border-b">
                <td className="p-3">{t.transaction_date}</td>
                <td className="p-3 capitalize">{t.type}</td>
                <td className={`p-3 text-right ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={3} className="p-6 text-center text-gray-500">No transactions recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
