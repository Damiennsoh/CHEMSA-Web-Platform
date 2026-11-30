import { createClient } from '@/lib/supabase/server';
import EventRegistrationButton from '@/components/events/EventRegistrationButton';

export default async function MemberEventsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .gte('event_date', new Date().toISOString().split('T')[0])
    .order('event_date', { ascending: true });

  const { data: registrations } = user
    ? await supabase.from('event_registrations').select('event_id').eq('member_id', user.id)
    : { data: [] };
  const registeredIds = new Set((registrations ?? []).map((r) => r.event_id));

  const { data: pastEvents } = await supabase
    .from('events')
    .select('*')
    .lt('event_date', new Date().toISOString().split('T')[0])
    .order('event_date', { ascending: false })
    .limit(10);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Events</h1>

      <h2 className="text-lg font-semibold mb-3">Upcoming</h2>
      <div className="space-y-4 mb-10">
        {(events ?? []).map((event) => (
          <div key={event.id} className="bg-white p-5 rounded-lg shadow border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-semibold text-lg">{event.title}</h3>
              {event.description && <p className="text-sm text-gray-600 mt-1">{event.description}</p>}
              <p className="text-sm text-gray-500 mt-2">
                {new Date(event.event_date).toLocaleDateString()}
                {event.event_time && ` · ${event.event_time}`}
                {event.location && ` · ${event.location}`}
              </p>
            </div>
            {event.requires_registration && user && (
              <EventRegistrationButton eventId={event.id} registered={registeredIds.has(event.id)} />
            )}
          </div>
        ))}
        {(events ?? []).length === 0 && <p className="text-gray-500">No upcoming events.</p>}
      </div>

      <h2 className="text-lg font-semibold mb-3">Past Events</h2>
      <div className="space-y-3">
        {(pastEvents ?? []).map((event) => (
          <div key={event.id} className="bg-white p-4 rounded-lg shadow-sm border opacity-75">
            <h3 className="font-medium">{event.title}</h3>
            <p className="text-sm text-gray-500">
              {new Date(event.event_date).toLocaleDateString()}{event.location && ` · ${event.location}`}
            </p>
          </div>
        ))}
        {(pastEvents ?? []).length === 0 && <p className="text-gray-500">No past events.</p>}
      </div>
    </div>
  );
}
