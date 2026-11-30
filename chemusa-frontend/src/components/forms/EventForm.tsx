'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function EventForm() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [requiresRegistration, setRequiresRegistration] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('events').insert({
      title,
      description,
      event_date: date,
      event_time: time || null,
      location,
      requires_registration: requiresRegistration,
      created_by: user?.id,
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      setMessage('Event created.');
      setTitle(''); setDescription(''); setDate(''); setTime(''); setLocation('');
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow border max-w-2xl mb-8">
      <h2 className="text-xl font-bold mb-4">Create Event</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <input type="text" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="p-2 border rounded sm:col-span-2" required />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="p-2 border rounded" required />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="p-2 border rounded" />
        <input type="text" placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="p-2 border rounded" />
      </div>
      <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-2 border rounded mb-4" rows={3} />
      <label className="flex items-center gap-2 mb-4 text-sm">
        <input type="checkbox" checked={requiresRegistration} onChange={(e) => setRequiresRegistration(e.target.checked)} />
        Requires member registration
      </label>
      {message && <p className={`mb-4 text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>{message}</p>}
      <button type="submit" disabled={loading} className="bg-primary text-white px-6 py-2 rounded hover:bg-secondary disabled:opacity-50">
        {loading ? 'Creating...' : 'Create Event'}
      </button>
    </form>
  );
}
