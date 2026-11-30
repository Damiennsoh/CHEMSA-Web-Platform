import TransactionForm from '@/components/forms/TransactionForm';
import { createClient } from '@/lib/supabase/server';

function formatCents(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

export default async function AdminFinancePage() {
  const supabase = await createClient();
  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .order('transaction_date', { ascending: false })
    .limit(20);

  const income = (transactions ?? [])
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expenditure = (transactions ?? [])
    .filter((t) => t.type === 'expenditure')
    .reduce((sum, t) => sum + Number(t.amount), 0);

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

      <h2 className="text-xl font-bold mt-10 mb-4">Recent Transactions</h2>
      <div className="bg-white rounded-lg shadow-md overflow-x-auto">
        <table className="w-full text-left border-collapse">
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
            {(transactions ?? []).map((t) => (
              <tr key={t.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{t.transaction_date}</td>
                <td className="p-3 capitalize">{t.type}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3">{t.description}</td>
                <td className={`p-3 text-right font-medium ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
              </tr>
            ))}
            {(transactions ?? []).length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No transactions recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
