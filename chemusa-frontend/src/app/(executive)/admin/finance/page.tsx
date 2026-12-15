import TransactionForm from '@/components/forms/TransactionForm';
import CategoryManager from '@/components/finance/CategoryManager';
import DuesManager from '@/components/finance/DuesManager';
import TransactionLedger from '@/components/finance/TransactionLedger';
import DuesReport from '@/components/finance/DuesReport';
import { createClient } from '@/lib/supabase/server';
import { formatCents, getAllTransactions, getDuesPeriods, getMemberNames, getTransactions } from '@/lib/data/finance';

export default async function AdminFinancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: me } = user
    ? await supabase.from('members').select('role').eq('id', user.id).single()
    : { data: null };
  const isAdmin = me?.role === 'admin';

  const [rows, myTransactions, duesPeriods] = await Promise.all([
    getAllTransactions(),
    user ? getTransactions(user.id) : Promise.resolve([]),
    getDuesPeriods(),
  ]);
  const nameMap = await getMemberNames([...rows.flatMap((t) => [t.payer_id, t.recorded_by]), user?.id ?? null]);
  const periodNames = new Map(duesPeriods.map((p) => [p.id, p.name]));
  const { data: memberRows } = isAdmin
    ? await supabase.from('members').select('id, full_name, status')
    : { data: [] };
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

      <TransactionForm duesPeriods={duesPeriods} />

      <h2 className="text-xl font-bold mt-10 mb-4">My Transactions</h2>
      <p className="text-sm text-gray-500 mb-3">Transactions recorded against your name.</p>
      <div className="bg-white rounded-lg shadow border overflow-x-auto mb-8 max-w-4xl">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Date</th>
              <th className="p-3">Type</th>
              <th className="p-3">Category</th>
              <th className="p-3">Description</th>
              <th className="p-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {myTransactions.map((transaction) => (
              <tr key={transaction.id} className="border-b">
                <td className="p-3 whitespace-nowrap">{transaction.transaction_date}</td>
                <td className="p-3 capitalize">{transaction.type}</td>
                <td className="p-3">{transaction.category}</td>
                <td className="p-3">{transaction.description}</td>
                <td className={`p-3 text-right ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {transaction.type === 'income' ? '+' : '-'}{formatCents(Number(transaction.amount))}
                </td>
              </tr>
            ))}
            {myTransactions.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No transactions recorded against your name yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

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

      <h2 className="text-xl font-bold mb-4">Transactions</h2>
      <TransactionLedger
        transactions={rows}
        memberNames={Object.fromEntries(nameMap)}
        periodNames={Object.fromEntries(periodNames)}
        duesPeriods={duesPeriods}
      />

      {isAdmin && <DuesReport periods={duesPeriods} transactions={rows} members={memberRows ?? []} />}
      {isAdmin && <CategoryManager />}
      {isAdmin && <DuesManager />}
    </div>
  );
}
