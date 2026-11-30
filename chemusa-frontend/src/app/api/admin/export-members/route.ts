import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const HEADERS = ['full_name', 'student_id', 'email', 'academic_level', 'year_of_admission', 'phone', 'committee_role', 'status', 'role', 'created_at'];

function csvCell(v: unknown) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const { data: member } = await supabase.from('members').select('role, status').eq('id', user.id).single();
  if (member?.status !== 'active' || (member?.role !== 'admin' && member?.role !== 'officer')) {
    return NextResponse.json({ error: 'Officer access required' }, { status: 403 });
  }

  const service = createServiceClient();
  const { data: members, error } = await service.from('members').select('*').order('created_at');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const csv = [
    HEADERS.join(','),
    ...(members ?? []).map((m: any) => HEADERS.map((h) => csvCell(m[h])).join(',')),
  ].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="chemusa-members-backup-${new Date().toISOString().split('T')[0]}.csv"`,
    },
  });
}
