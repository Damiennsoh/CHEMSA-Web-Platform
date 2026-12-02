'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

type DuesPeriod = {
  id: string; name: string; period_type: 'semester' | 'year';
  amount: number; due_date: string | null; active: boolean;
};

export default function DuesManager() {
  const [periods, setPeriods] = useState<DuesPeriod[]>([]);
  const [name, setName] = useState('');
  const [periodType, setPeriodType] = useState<'semester' | 'year'>('semester');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  const load = async () => {
    const { data } = await supabase.from('dues_periods').select('*').order('due_date', { ascending: false, nullsFirst: false });
    setPeriods((data ?? []) as DuesPeriod[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!name.trim() || !amount) return;
    const { error } = await supabase.from('dues_periods').insert({
      name: name.trim(),
      period_type: periodType,
      amount: Math.round(parseFloat(amount) * 100),
      due_date: dueDate || null,
    });
    if (error) toast.error(`Failed: ${error.message}`);
    else { setName(''); setAmount(''); setDueDate(''); toast.success('Dues period added'); load(); router.refresh(); }
  };

  const toggle = async (p: DuesPeriod) => {
    await supabase.from('dues_periods').update({ active: !p.active }).eq('id', p.id);
    toast.success(p.active ? 'Period disabled' : 'Period enabled');
    load();
    router.refresh();
  };

  const remove = async (p: DuesPeriod) => {
    if (!confirm(`Delete dues period "${p.name}"?`)) return;
    await supabase.from('dues_periods').delete().eq('id', p.id);
    toast.success('Dues period deleted');
    load();
    router.refresh();
  };

  if (loading) return null;

  const fmt = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  return (
    <div className="bg-white p-6 rounded-lg shadow border mt-8">
      <h2 className="text-xl font-bold mb-1">Dues Periods</h2>
      <p className="text-sm text-gray-500 mb-4">Define membership dues per semester or academic year. Members see their paid/missed status on their finance page.</p>

      <ul className="space-y-1 mb-4">
        {periods.map((p) => (
          <li key={p.id} className={`flex items-center justify-between text-sm px-2 py-1.5 rounded border ${p.active ? '' : 'opacity-40 line-through'}`}>
            <span>
              <span className="font-medium">{p.name}</span>
              <span className="text-gray-500"> — {p.period_type}, {fmt(p.amount)}{p.due_date ? `, due ${p.due_date}` : ''}</span>
            </span>
            <span className="flex gap-2">
              <button onClick={() => toggle(p)} className="text-xs text-primary hover:underline">{p.active ? 'Disable' : 'Enable'}</button>
              <button onClick={() => remove(p)} className="text-xs text-red-600 hover:underline">Delete</button>
            </span>
          </li>
        ))}
        {periods.length === 0 && <li className="text-sm text-gray-500 px-2 py-1">No dues periods yet.</li>}
      </ul>

      <div className="flex flex-wrap gap-2 items-center">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Fall 2025" className="p-2 border rounded text-sm w-40" />
        <select value={periodType} onChange={(e) => setPeriodType(e.target.value as 'semester' | 'year')} className="p-2 border rounded text-sm">
          <option value="semester">Per Semester</option>
          <option value="year">Per Year</option>
        </select>
        <input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount ($)" className="p-2 border rounded text-sm w-32" />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="p-2 border rounded text-sm" title="Due date (optional)" />
        <button onClick={add} className="bg-primary text-white px-4 py-2 rounded text-sm hover:bg-secondary">Add Period</button>
      </div>
    </div>
  );
}
