'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

interface Props {
  eventId: string;
  memberId: string;
  name: string;
  initialAttended: boolean;
}

export default function AttendanceToggle({ eventId, memberId, name, initialAttended }: Props) {
  const [attended, setAttended] = useState(initialAttended);
  const supabase = createClient();
  const router = useRouter();

  const toggle = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const next = !attended;
    const { error } = await supabase.from('attendance').upsert(
      { event_id: eventId, member_id: memberId, attended: next, recorded_by: user?.id },
      { onConflict: 'event_id,member_id' }
    );
    if (!error) {
      setAttended(next);
      router.refresh();
    } else {
      toast.error('Failed to update attendance');
    }
  };

  return (
    <label className="flex items-center gap-3 p-2 hover:bg-gray-50 cursor-pointer">
      <input type="checkbox" checked={attended} onChange={toggle} className="w-4 h-4" />
      <span className="text-sm">{name}</span>
    </label>
  );
}
