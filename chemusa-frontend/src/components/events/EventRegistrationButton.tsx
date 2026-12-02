'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

export default function EventRegistrationButton({ eventId, registered }: { eventId: string; registered: boolean }) {
  const [isRegistered, setIsRegistered] = useState(registered);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const toggle = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    if (isRegistered) {
      const { error } = await supabase.from('event_registrations').delete().eq('event_id', eventId).eq('member_id', user.id);
      if (!error) { setIsRegistered(false); toast.success('Registration cancelled'); }
      else toast.error('Failed to cancel registration');
    } else {
      const { error } = await supabase.from('event_registrations').insert({ event_id: eventId, member_id: user.id });
      if (!error) { setIsRegistered(true); toast.success('Registered for event'); }
      else toast.error(error.code === '23505' ? 'You are already registered' : 'Registration failed');
    }
    setLoading(false);
    router.refresh();
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`px-4 py-2 rounded text-sm font-medium disabled:opacity-50 ${
        isRegistered
          ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          : 'bg-primary text-white hover:bg-secondary'
      }`}
    >
      {loading ? '...' : isRegistered ? 'Registered ✓' : 'Register'}
    </button>
  );
}
