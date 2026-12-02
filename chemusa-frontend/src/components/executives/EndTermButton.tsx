'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

export default function EndTermButton({ executiveId }: { executiveId: string }) {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const endTerm = async () => {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const { error } = await supabase.from('executives').update({ is_current: false, term_end: today }).eq('id', executiveId);
    setLoading(false);
    if (error) toast.error('Failed to end term');
    else { toast.success('Term ended'); router.refresh(); }
  };

  return (
    <button onClick={endTerm} disabled={loading} className="text-xs text-red-600 hover:underline disabled:opacity-50">
      {loading ? '...' : 'End term'}
    </button>
  );
}
