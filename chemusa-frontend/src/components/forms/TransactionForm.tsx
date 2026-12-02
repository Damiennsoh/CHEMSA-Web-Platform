'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

const FALLBACK_INCOME = ['Membership Dues', 'Fundraising', 'Donations', 'Event Fees', 'Project Income', 'Other Income'];
const FALLBACK_EXPENSE = ['Events', 'Transportation', 'Printing', 'Equipment/Materials', 'Projects', 'Administrative', 'Other'];
const MEMBER_SPECIFIC_CATEGORIES = ['Membership Dues', 'Event Fees'];

type DuesPeriodOption = { id: string; name: string; amount: number };

export default function TransactionForm({ duesPeriods: propPeriods }: { duesPeriods?: DuesPeriodOption[] } = {}) {
  const [type, setType] = useState<'income' | 'expenditure'>('income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [incomeCategories, setIncomeCategories] = useState<string[]>(FALLBACK_INCOME);
  const [expenseCategories, setExpenseCategories] = useState<string[]>(FALLBACK_EXPENSE);
  const [payerId, setPayerId] = useState('');
  const [duesPeriodId, setDuesPeriodId] = useState('');
  const [duesPeriods, setDuesPeriods] = useState<DuesPeriodOption[]>(propPeriods ?? []);
  const [members, setMembers] = useState<{ id: string; full_name: string }[]>([]);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    supabase.from('finance_categories').select('type, name').eq('active', true).then(({ data }) => {
      if (!data || data.length === 0) return;
      setIncomeCategories(data.filter((c) => c.type === 'income').map((c) => c.name));
      setExpenseCategories(data.filter((c) => c.type === 'expenditure').map((c) => c.name));
    });
    supabase.from('members').select('id, full_name').eq('status', 'active').order('full_name')
      .then(({ data }) => { if (data) setMembers(data); });
    if (propPeriods) return;
    supabase.from('dues_periods').select('id, name, amount').eq('active', true).order('due_date', { ascending: false })
      .then(({ data }) => { if (data) setDuesPeriods(data); });
  }, [supabase, propPeriods]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const amountInCents = Math.round(parseFloat(amount) * 100);
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('transactions').insert([
      {
        type,
        category,
        amount: amountInCents,
        description,
        transaction_date: date,
        payer_id: MEMBER_SPECIFIC_CATEGORIES.includes(category) ? payerId : null,
        dues_period_id: category === 'Membership Dues' ? duesPeriodId || null : null,
        recorded_by: user?.id,
      },
    ]);

    if (error) {
      toast.error(`Failed to record transaction: ${error.message}`);
    } else {
      toast.success('Transaction recorded successfully');
      setAmount('');
      setDescription('');
      setPayerId('');
      setDuesPeriodId('');
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md max-w-2xl">
      <h2 className="text-xl font-bold mb-4 text-gray-800">Record New Transaction</h2>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => { setType(e.target.value as 'income' | 'expenditure'); setCategory(''); }}
            className="w-full p-2 border rounded"
          >
            <option value="income">Income</option>
            <option value="expenditure">Expenditure</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full p-2 border rounded"
            required
          >
            <option value="">Select Category</option>
            {(type === 'income' ? incomeCategories : expenseCategories).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {MEMBER_SPECIFIC_CATEGORIES.includes(category) && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Member who paid</label>
          <select value={payerId} onChange={(e) => setPayerId(e.target.value)} className="w-full p-2 border rounded" required>
            <option value="">Select member...</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
          </select>
        </div>
      )}

      {category === 'Membership Dues' && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Dues period</label>
          <select value={duesPeriodId} onChange={(e) => setDuesPeriodId(e.target.value)} className="w-full p-2 border rounded">
            <option value="">No specific period</option>
            {duesPeriods.map((p) => (
              <option key={p.id} value={p.id}>{p.name} (${(p.amount / 100).toFixed(2)})</option>
            ))}
          </select>
          {duesPeriods.length === 0 && (
            <p className="text-xs text-amber-600 mt-1">No dues periods yet — an admin can create them in the Dues Periods section below.</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-2 border rounded"
            placeholder="0.00"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full p-2 border rounded"
          rows={3}
          placeholder="e.g., Payment for printing workshop flyers"
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-primary text-white p-2 rounded hover:bg-secondary disabled:bg-gray-400"
      >
        {loading ? 'Recording...' : 'Record Transaction'}
      </button>
    </form>
  );
}
