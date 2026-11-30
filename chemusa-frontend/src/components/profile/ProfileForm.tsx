'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Member } from '@/types/database';

export default function ProfileForm({ member }: { member: Member }) {
  const [phone, setPhone] = useState(member.phone ?? '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const { error } = await supabase.from('members').update({ phone }).eq('id', member.id);
    setMessage(error ? `Error: ${error.message}` : 'Profile updated.');
    setLoading(false);
    router.refresh();
  };

  const fields: [string, string][] = [
    ['Full name', member.full_name],
    ['Student ID', member.student_id || 'N/A'],
    ['Email', member.email],
    ['Academic level', member.academic_level || 'N/A'],
    ['Year of admission', member.year_of_admission?.toString() || 'N/A'],
    ['Membership status', member.status],
    ['Role', member.committee_role || 'Member'],
  ];

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow border max-w-xl">
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 mb-6">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-semibold uppercase text-gray-400">{label}</dt>
            <dd className="mt-1 text-sm text-gray-800">{value}</dd>
          </div>
        ))}
      </dl>

      <label className="block text-sm font-medium text-gray-700 mb-1">Phone (contact)</label>
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="w-full p-2 border rounded mb-4"
        placeholder="+231 ..."
      />
      <p className="text-xs text-gray-400 mb-4">Official fields (level, status, roles) can only be changed by officers.</p>

      {message && <p className={`mb-4 text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>{message}</p>}
      <button type="submit" disabled={loading} className="bg-primary text-white px-6 py-2 rounded hover:bg-secondary disabled:opacity-50">
        {loading ? 'Saving...' : 'Save Contact Info'}
      </button>
    </form>
  );
}
