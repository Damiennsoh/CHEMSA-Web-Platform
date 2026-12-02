'use client';

import { useMemo, useState } from 'react';
import TransactionActions from './TransactionActions';

export type LedgerTransaction = {
  id: string; type: 'income' | 'expenditure'; category: string; amount: number;
  description: string; transaction_date: string;
  payer_id: string | null; dues_period_id: string | null; recorded_by: string | null;
};

function formatCents(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

type DuesPeriodOption = { id: string; name: string; amount: number };

export default function TransactionLedger({
  transactions,
  memberNames,
  periodNames,
  duesPeriods,
}: {
  transactions: LedgerTransaction[];
  memberNames: Record<string, string>;
  periodNames: Record<string, string>;
  duesPeriods?: DuesPeriodOption[];
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.category))).sort(),
    [transactions]
  );
  const periods = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.dues_period_id).filter(Boolean) as string[])),
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (periodFilter !== 'all' && t.dues_period_id !== periodFilter) return false;
      if (!q) return true;
      const payer = t.payer_id ? memberNames[t.payer_id] ?? '' : '';
      const recorder = t.recorded_by ? memberNames[t.recorded_by] ?? '' : '';
      return [t.description, t.category, payer, recorder, periodNames[t.dues_period_id ?? ''] ?? '']
        .some((field) => field.toLowerCase().includes(q));
    });
  }, [transactions, query, typeFilter, categoryFilter, periodFilter, memberNames, periodNames]);

  const hasFilters = query || typeFilter !== 'all' || categoryFilter !== 'all' || periodFilter !== 'all';

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, description, category..."
          className="p-2 border rounded text-sm flex-1 min-w-48"
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="p-2 border rounded text-sm">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expenditure">Expenditure</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="p-2 border rounded text-sm">
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {periods.length > 0 && (
          <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className="p-2 border rounded text-sm">
            <option value="all">All periods</option>
            {periods.map((id) => <option key={id} value={id}>{periodNames[id] ?? id}</option>)}
          </select>
        )}
      </div>
      <p className="text-xs text-gray-500 mb-2">{filtered.length} of {transactions.length} transactions{hasFilters ? ' (filtered)' : ''}</p>

      <div className="bg-white rounded-lg shadow-md overflow-auto max-h-[32rem] border">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10">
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
            {filtered.map((t) => (
              <tr key={t.id} className="border-b hover:bg-gray-50">
                <td className="p-3 whitespace-nowrap">{t.transaction_date}</td>
                <td className="p-3 capitalize">{t.type}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3 max-w-48 truncate" title={t.description}>{t.description}</td>
                <td className="p-3">{t.payer_id ? memberNames[t.payer_id] ?? '—' : '—'}</td>
                <td className="p-3">{t.dues_period_id ? periodNames[t.dues_period_id] ?? '—' : '—'}</td>
                <td className="p-3">{t.recorded_by ? memberNames[t.recorded_by] ?? '—' : '—'}</td>
                <td className={`p-3 text-right font-medium whitespace-nowrap ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCents(Number(t.amount))}
                </td>
                <td className="p-3"><TransactionActions tx={t} duesPeriods={duesPeriods} /></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="p-6 text-center text-gray-500">
                {transactions.length === 0 ? 'No transactions recorded yet.' : 'No transactions match your filters.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
