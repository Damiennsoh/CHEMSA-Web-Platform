import TransactionForm from '@/components/forms/TransactionForm';
import CategoryManager from '@/components/finance/CategoryManager';
import DuesManager from '@/components/finance/DuesManager';
import TransactionActions from '@/components/finance/TransactionActions';
import { createClient } from '@/lib/supabase/server';
import { getMemberNames, getDuesPeriods } from '@/lib/data/finance';

function formatCents(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

export default async function AdminFinancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: me } = user
    ? await supabase.from('members').select('role').eq('id', user.id).single()
    : { data: null };
  const isAdmin = me?.role === 'admin';

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .order('transaction_date', { ascending: false })
    .limit(500);

  const rows = transactions ?? [];
  const nameMap = await getMemberNames(rows.flatMap((t) => [t.payer_id, t.recorded_by]));
  const duesPeriods = await getDuesPeriods();
  const periodNames = new Map(duesPeriods.map((p) => [p.id, p.name]));
  const income = rows.filter((t) => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const expenditure = rows.filter((t) => t.type === 'expenditure').reduce((sum, t) => sum + Number(t.amount), 0);

  // Monthly summary
  const monthly = new Map<string, { income: number; expenditure: number }>();
  for (const t of rows) {
    const month = String(t.transaction_date).slice(0, 7);
    const entry = monthly.get(month) ?? { income: 0, expenditure: 0 };
    entry[t.type === 'income' ? 'income' : 'expenditure'] += Number(t.amount);
    monthly.set(month, entry);
  }
  const monthlyRows = Array.from(monthly.entries()).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Financial Ledger</h1>

      <div className="grid grid-cols-3 gap-4 mb-8 max-w-2xl">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Income</p>
          <p className="text-2xl font-bold text-green-600">{formatCents(income)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Expenditure</p>
          <p className="text-2xl font-bold text-red-600">{formatCents(expenditure)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Balance</p>
          <p className="text-2xl font-bold">{formatCents(income - expenditure)}</p>
        </div>
      </div>

      <TransactionForm />

      <h2 className="text-xl font-bold mt-10 mb-4">Monthly Summary</h2>
      <div className="bg-white rounded-lg shadow border overflow-x-auto mb-8 max-w-2xl">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Month</th>
              <th className="p-3 text-right">Income</th>
              <th className="p-3 text-right">Expenditure</th>
              <th className="p-3 text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {monthlyRows.map(([month, v]) => (
              <tr key={month} className="border-b">
                <td className="p-3 font-medium">{month}</td>
                <td className="p-3 text-right text-green-600">{formatCents(v.income)}</td>
                <td className="p-3 text-right text-red-600">{formatCents(v.expenditure)}</td>
                <td className={`p-3 text-right font-medium ${v.income - v.expenditure >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {formatCents(v.income - v.expenditure)}
                </td>
              </tr>
            ))}
            {monthlyRows.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-gray-500">No transactions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="text-xl font-bold mb-4">Recent Transactions</h2>
      <div className="bg-white rounded-lg shadow-md overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Date</th>
              <th className="p-3">Type</th>
              <th className="p-3">Category</th>
              <th className="p-3">Description</th>
              <th className="p-3">Payer</th>
              <th className="p-3">Period</th>
              <th className="p-3">Recorded by</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 20).map((t) => (
              <tr key={t.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{t.transaction_date}</td>
                <td className="p-3 capitalize">{t.type}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3">{t.description}</td>
                <td className="p-3">{t.payer_id ? nameMap.get(t.payer_id) ?? '—' : '—'}</td>
                <td className="p-3">{t.dues_period_id ? periodNames.get(t.dues_period_id) ?? '—' : '—'}</td>
                <td className="p-3">{t.recorded_by ? nameMap.get(t.recorded_by) ?? '—' : '—'}</td>
                <td className={`p-3 text-right font-medium ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
                <td className="p-3"><TransactionActions tx={t} /></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={9} className="p-6 text-center text-gray-500">No transactions recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isAdmin && <CategoryManager />}
      {isAdmin && <DuesManager />}
    </div>
  );
}
