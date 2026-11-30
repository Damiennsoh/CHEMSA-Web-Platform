import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: member } = await supabase.from('members').select('role, status').eq('id', user.id).single();
  if (member?.status !== 'active' || member?.role !== 'admin') return null;
  return user;
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = cells[i] ?? ''; });
    return row;
  });
}

function tempPassword() {
  return `CHM-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

  const { csv } = await request.json();
  if (!csv || typeof csv !== 'string') {
    return NextResponse.json({ error: 'Missing csv field' }, { status: 400 });
  }

  const rows = parseCsv(csv);
  if (rows.length === 0) {
    return NextResponse.json({ error: 'No data rows found in CSV' }, { status: 400 });
  }

  const service = createServiceClient();
  const results: { email: string; status: string; temp_password?: string; error?: string }[] = [];

  for (const row of rows) {
    const email = row.email?.toLowerCase();
    if (!email || !email.includes('@')) {
      results.push({ email: row.email || '(blank)', status: 'skipped', error: 'Invalid email' });
      continue;
    }

    const password = row.password || tempPassword();
    const { data: created, error: createError } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: row.full_name || '',
        student_id: row.student_id || '',
        academic_level: row.academic_level || '',
        year_of_admission: row.year_of_admission ? parseInt(row.year_of_admission, 10) : null,
      },
    });

    if (createError) {
      results.push({ email, status: 'failed', error: createError.message });
      continue;
    }

    // Trigger creates the member row; fill in remaining fields
    const { error: updateError } = await service.from('members').update({
      full_name: row.full_name || undefined,
      student_id: row.student_id || null,
      academic_level: (row.academic_level || null) as any,
      year_of_admission: row.year_of_admission ? parseInt(row.year_of_admission, 10) : null,
      phone: row.phone || null,
      committee_role: row.committee_role || null,
      status: (['active', 'inactive', 'pending'].includes(row.status) ? row.status : 'active') as any,
      role: (['member', 'officer', 'admin'].includes(row.role) ? row.role : 'member') as any,
    }).eq('id', created.user.id);

    results.push({
      email,
      status: updateError ? 'partial' : 'created',
      temp_password: row.password ? undefined : password,
      error: updateError?.message,
    });
  }

  return NextResponse.json({ imported: results.length, results });
}
