'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

const FALLBACK_INCOME = ['Membership Dues', 'Fundraising', 'Donations', 'Event Fees', 'Project Income', 'Other Income'];
const FALLBACK_EXPENSE = ['Events', 'Transportation', 'Printing', 'Equipment/Materials', 'Projects', 'Administrative', 'Other'];
const MEMBER_SPECIFIC_CATEGORIES = ['Membership Dues', 'Event Fees'];

type Tx = {
  id: string; type: 'income' | 'expenditure'; category: string; amount: number;
  description: string; transaction_date: string; payer_id: string | null; dues_period_id: string | null;
};

type DuesPeriodOption = { id: string; name: string; amount: number };

export default function TransactionActions({ tx, duesPeriods: propPeriods }: { tx: Tx; duesPeriods?: DuesPeriodOption[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState(tx.type);
  const [category, setCategory] = useState(tx.category);
  const [amount, setAmount] = useState((tx.amount / 100).toFixed(2));
  const [description, setDescription] = useState(tx.description);
  const [date, setDate] = useState(tx.transaction_date);
  const [payerId, setPayerId] = useState(tx.payer_id ?? '');
  const [duesPeriodId, setDuesPeriodId] = useState(tx.dues_period_id ?? '');
  const [incomeCategories, setIncomeCategories] = useState<string[]>(FALLBACK_INCOME);
  const [expenseCategories, setExpenseCategories] = useState<string[]>(FALLBACK_EXPENSE);
  const [members, setMembers] = useState<{ id: string; full_name: string }[]>([]);
  const [duesPeriods, setDuesPeriods] = useState<DuesPeriodOption[]>(propPeriods ?? []);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    supabase.from('finance_categories').select('type, name').eq('active', true).then(({ data }) => {
      if (data && data.length > 0) {
        setIncomeCategories(data.filter((c) => c.type === 'income').map((c) => c.name));
        setExpenseCategories(data.filter((c) => c.type === 'expenditure').map((c) => c.name));
      }
    });
    supabase.from('members').select('id, full_name').eq('status', 'active').order('full_name')
      .then(({ data }) => { if (data) setMembers(data); });
    if (!propPeriods) {
      supabase.from('dues_periods').select('id, name, amount').eq('active', true)
        .then(({ data }) => { if (data) setDuesPeriods(data); });
    }
  }, [open, supabase, propPeriods]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('transactions').update({
      type,
      category,
      amount: Math.round(parseFloat(amount) * 100),
      description,
      transaction_date: date,
      payer_id: MEMBER_SPECIFIC_CATEGORIES.includes(category) ? payerId || null : null,
      dues_period_id: category === 'Membership Dues' ? duesPeriodId || null : null,
    }).eq('id', tx.id);
    setSaving(false);
    if (error) toast.error(`Failed to update: ${error.message}`);
    else { toast.success('Transaction updated'); setOpen(false); router.refresh(); }
  };

  const remove = async () => {
    if (!confirm('Delete this transaction? This cannot be undone.')) return;
    const { error } = await supabase.from('transactions').delete().eq('id', tx.id);
    if (error) toast.error(`Failed to delete: ${error.message}`);
    else { toast.success('Transaction deleted'); router.refresh(); }
  };

  const inputCls = 'w-full p-2 border rounded text-sm';

  return (
    <>
      <div className="flex gap-1 justify-end">
        <button onClick={() => setOpen(true)} className="text-xs text-primary hover:underline px-2 py-1">Edit</button>
        <button onClick={remove} className="text-xs text-red-600 hover:underline px-2 py-1">Delete</button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">Edit Transaction</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <label className="text-sm font-medium text-gray-700">Type
                <select value={type} onChange={(e) => { setType(e.target.value as 'income' | 'expenditure'); setCategory(''); }} className={inputCls}>
                  <option value="income">Income</option>
                  <option value="expenditure">Expenditure</option>
                </select>
              </label>
              <label className="text-sm font-medium text-gray-700">Category
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                  <option value="">Select...</option>
                  {(type === 'income' ? incomeCategories : expenseCategories).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-gray-700">Amount ($)
                <input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
              </label>
              <label className="text-sm font-medium text-gray-700">Date
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </label>
            </div>
            {MEMBER_SPECIFIC_CATEGORIES.includes(category) && (
              <label className="block text-sm font-medium text-gray-700 mb-3">Member who paid
                <select value={payerId} onChange={(e) => setPayerId(e.target.value)} className={`${inputCls} mt-1`}>
                  <option value="">Select member...</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                </select>
              </label>
            )}
            {category === 'Membership Dues' && (
              <label className="block text-sm font-medium text-gray-700 mb-3">Dues period
                <select value={duesPeriodId} onChange={(e) => setDuesPeriodId(e.target.value)} className={`${inputCls} mt-1`}>
                  <option value="">No specific period</option>
                  {duesPeriods.map((p) => <option key={p.id} value={p.id}>{p.name} (${(p.amount / 100).toFixed(2)})</option>)}
                </select>
              </label>
            )}
            <label className="block text-sm font-medium text-gray-700 mb-4">Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={`${inputCls} mt-1`} />
            </label>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setOpen(false)} className="border px-4 py-2 rounded text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={save} disabled={saving} className="bg-primary text-white px-4 py-2 rounded text-sm hover:bg-secondary disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
