'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Member } from '@/types/database';

export default function ExecutiveForm({ members }: { members: Member[] }) {
  const [memberId, setMemberId] = useState('');
  const [office, setOffice] = useState('');
  const [termStart, setTermStart] = useState(new Date().toISOString().split('T')[0]);
  const [termEnd, setTermEnd] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('executives').insert({
      member_id: memberId,
      office,
      term_start: termStart,
      term_end: termEnd || null,
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      // Grant officer role so they can access admin functions
      await supabase.from('members').update({ role: 'officer', status: 'active' }).eq('id', memberId);
      setMessage('Executive assigned.');
      setMemberId(''); setOffice(''); setTermEnd('');
      router.refresh();
    }
    setLoading(false);
  };

  const activeMembers = members.filter((m) => m.status === 'active');

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow border max-w-2xl mb-8">
      <h2 className="text-xl font-bold mb-4">Assign Executive Office</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className="p-2 border rounded" required>
          <option value="">Select member...</option>
          {activeMembers.map((m) => (
            <option key={m.id} value={m.id}>{m.full_name} {m.student_id ? `(${m.student_id})` : ''}</option>
          ))}
        </select>
        <input type="text" placeholder="Office (e.g. President, Financial Secretary)" value={office} onChange={(e) => setOffice(e.target.value)} className="p-2 border rounded" required />
        <label className="text-sm text-gray-600">Term start
          <input type="date" value={termStart} onChange={(e) => setTermStart(e.target.value)} className="mt-1 w-full p-2 border rounded" required />
        </label>
        <label className="text-sm text-gray-600">Term end (optional)
          <input type="date" value={termEnd} onChange={(e) => setTermEnd(e.target.value)} className="mt-1 w-full p-2 border rounded" />
        </label>
      </div>
      {message && <p className={`mb-4 text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>{message}</p>}
      <button type="submit" disabled={loading || !memberId} className="bg-primary text-white px-6 py-2 rounded hover:bg-secondary disabled:opacity-50">
        {loading ? 'Assigning...' : 'Assign Office'}
      </button>
    </form>
  );
}
