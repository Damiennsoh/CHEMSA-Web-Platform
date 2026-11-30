import { createClient } from '@/lib/supabase/server';

export default async function ExecutivesPage() {
  const supabase = await createClient();
  const { data: executives } = await supabase
    .from('executives')
    .select('office, term_start, members(full_name, student_id)')
    .eq('is_current', true)
    .order('term_start', { ascending: false });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold mb-2">Executive Team</h1>
      <p className="text-gray-600 mb-8">The student leaders of CHEMUSA, University of Liberia.</p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(executives ?? []).map((e: any, i: number) => (
          <div key={i} className="bg-white p-5 rounded-lg shadow border">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{e.office}</p>
            <p className="text-lg font-semibold mt-1">{e.members?.full_name ?? '—'}</p>
            {e.members?.student_id && <p className="text-sm text-gray-500">ID: {e.members.student_id}</p>}
            <p className="text-xs text-gray-400 mt-2">Since {new Date(e.term_start).toLocaleDateString()}</p>
          </div>
        ))}
      </div>

      {(executives ?? []).length === 0 && (
        <p className="text-gray-500">Executive information will be published soon.</p>
      )}
    </div>
  );
}
