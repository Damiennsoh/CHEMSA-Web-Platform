'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

type Category = { id: string; type: 'income' | 'expenditure'; name: string; active: boolean };

export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'income' | 'expenditure'>('income');
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  const load = async () => {
    const { data } = await supabase.from('finance_categories').select('*').order('type').order('name');
    setCategories((data ?? []) as Category[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!newName.trim()) return;
    const { error } = await supabase.from('finance_categories').insert({ type: newType, name: newName.trim() });
    if (error) toast.error(`Failed: ${error.message}`);
    else { setNewName(''); toast.success('Category added'); load(); router.refresh(); }
  };

  const toggle = async (cat: Category) => {
    await supabase.from('finance_categories').update({ active: !cat.active }).eq('id', cat.id);
    toast.success(cat.active ? 'Category disabled' : 'Category enabled');
    load();
    router.refresh();
  };

  const remove = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    await supabase.from('finance_categories').delete().eq('id', cat.id);
    toast.success('Category deleted');
    load();
    router.refresh();
  };

  if (loading) return null;

  const render = (type: 'income' | 'expenditure') => (
    <div className="flex-1 min-w-56">
      <h4 className="text-sm font-semibold capitalize mb-2">{type === 'income' ? 'Income' : 'Expenditure'} categories</h4>
      <ul className="space-y-1">
        {categories.filter((c) => c.type === type).map((cat) => (
          <li key={cat.id} className={`flex items-center justify-between text-sm px-2 py-1 rounded ${cat.active ? '' : 'opacity-40 line-through'}`}>
            <span>{cat.name}</span>
            <span className="flex gap-2">
              <button onClick={() => toggle(cat)} className="text-xs text-primary hover:underline">{cat.active ? 'Disable' : 'Enable'}</button>
              <button onClick={() => remove(cat)} className="text-xs text-red-600 hover:underline">Delete</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow border mt-8">
      <h2 className="text-xl font-bold mb-4">Manage Finance Categories</h2>
      <div className="flex flex-col sm:flex-row gap-6">
        {render('income')}
        {render('expenditure')}
      </div>
      <div className="mt-4 flex gap-2 items-center">
        <select value={newType} onChange={(e) => setNewType(e.target.value as 'income' | 'expenditure')} className="p-2 border rounded text-sm">
          <option value="income">Income</option>
          <option value="expenditure">Expenditure</option>
        </select>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category name" className="p-2 border rounded text-sm flex-1" />
        <button onClick={add} className="bg-primary text-white px-4 py-2 rounded text-sm hover:bg-secondary">Add</button>
      </div>
    </div>
  );
}
