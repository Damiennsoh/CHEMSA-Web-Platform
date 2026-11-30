import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import AttendanceToggle from '@/components/events/AttendanceToggle';

export default async function EventAttendancePage({ params }: { params: { id: string } }) {
  const supabase = await createClient();

  const { data: event } = await supabase.from('events').select('*').eq('id', params.id).single();
  if (!event) notFound();

  const { data: registrations } = await supabase
    .from('event_registrations')
    .select('member_id, members(full_name, student_id)')
    .eq('event_id', params.id);

  const { data: attendance } = await supabase
    .from('attendance')
    .select('member_id, attended')
    .eq('event_id', params.id);

  const attendedMap = new Map((attendance ?? []).map((a) => [a.member_id, a.attended]));
  const registrants = (registrations ?? []).map((r: any) => ({
    member_id: r.member_id,
    name: r.members?.full_name ?? 'Unknown',
    student_id: r.members?.student_id ?? '',
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Attendance — {event.title}</h1>
      <p className="text-sm text-gray-500 mb-6">
        {new Date(event.event_date).toLocaleDateString()}
        {event.location && ` · ${event.location}`} · {registrants.length} registered
      </p>

      <div className="bg-white rounded-lg shadow border max-w-2xl divide-y">
        {registrants.map((r) => (
          <AttendanceToggle
            key={r.member_id}
            eventId={event.id}
            memberId={r.member_id}
            name={`${r.name}${r.student_id ? ` (${r.student_id})` : ''}`}
            initialAttended={attendedMap.get(r.member_id) ?? false}
          />
        ))}
        {registrants.length === 0 && (
          <p className="p-6 text-center text-gray-500">No registrations for this event.</p>
        )}
      </div>
    </div>
  );
}
