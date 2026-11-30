'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function NotificationBell({ memberId, lastReadAt }: { memberId: string; lastReadAt: string | null }) {
  const [unread, setUnread] = useState(0);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      let query = supabase.from('announcements').select('id', { count: 'exact', head: true });
      if (lastReadAt) query = query.gt('created_at', lastReadAt);
      const { count } = await query;
      setUnread(count ?? 0);
    };
    load();
  }, [lastReadAt, supabase]);

  const open = async () => {
    await supabase.from('members').update({ last_announcement_read_at: new Date().toISOString() }).eq('id', memberId);
    setUnread(0);
    router.push('/dashboard/announcements');
  };

  return (
    <button onClick={open} aria-label="Announcements" className="relative grid size-9 place-items-center rounded-full bg-[#edf5e8] text-[#075c4d] hover:bg-[#dcead8]">
      <Bell aria-hidden="true" size={18} />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  );
}
