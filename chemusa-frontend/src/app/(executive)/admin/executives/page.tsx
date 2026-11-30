import { createClient } from '@/lib/supabase/server';
import ExecutiveForm from '@/components/forms/ExecutiveForm';
import EndTermButton from '@/components/executives/EndTermButton';
import type { Member } from '@/types/database';

export default async function AdminExecutivesPage() {
  const supabase = await createClient();

  const [{ data: executives }, { data: members }] = await Promise.all([
    supabase.from('executives').select('*, members(full_name, student_id)').order('is_current', { ascending: false }).order('term_start', { ascending: false }),
    supabase.from('members').select('*').eq('status', 'active'),
  ]);

  const current = (executives ?? []).filter((e: any) => e.is_current);
  const past = (executives ?? []).filter((e: any) => !e.is_current);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Executive Leadership</h1>
      <ExecutiveForm members={(members ?? []) as Member[]} />

      <h2 className="text-xl font-bold mb-4">Current Term</h2>
      <div className="bg-white rounded-lg shadow border overflow-x-auto mb-8">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Office</th>
              <th className="p-3">Name</th>
              <th className="p-3">Student ID</th>
              <th className="p-3">Term start</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {current.map((e: any) => (
              <tr key={e.id} className="border-b">
                <td className="p-3 font-medium">{e.office}</td>
                <td className="p-3">{e.members?.full_name ?? '—'}</td>
                <td className="p-3">{e.members?.student_id ?? '—'}</td>
                <td className="p-3">{new Date(e.term_start).toLocaleDateString()}</td>
                <td className="p-3"><EndTermButton executiveId={e.id} /></td>
              </tr>
            ))}
            {current.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No current executives.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="text-xl font-bold mb-4">Past Administrations</h2>
      <div className="bg-white rounded-lg shadow border overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Office</th>
              <th className="p-3">Name</th>
              <th className="p-3">Term</th>
            </tr>
          </thead>
          <tbody>
            {past.map((e: any) => (
              <tr key={e.id} className="border-b">
                <td className="p-3 font-medium">{e.office}</td>
                <td className="p-3">{e.members?.full_name ?? '—'}</td>
                <td className="p-3">
                  {new Date(e.term_start).toLocaleDateString()} — {e.term_end ? new Date(e.term_end).toLocaleDateString() : '—'}
                </td>
              </tr>
            ))}
            {past.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-gray-500">No past administrations recorded.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
