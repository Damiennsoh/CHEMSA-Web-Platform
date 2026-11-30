import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import EventForm from '@/components/forms/EventForm';

export default async function AdminEventsPage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from('events')
    .select('*')
    .order('event_date', { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Events & Activities</h1>
      <EventForm />

      <h2 className="text-xl font-bold mb-4">All Events</h2>
      <div className="bg-white rounded-lg shadow border overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Title</th>
              <th className="p-3">Date</th>
              <th className="p-3">Location</th>
              <th className="p-3">Registration</th>
              <th className="p-3">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {(events ?? []).map((event) => (
              <tr key={event.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{event.title}</td>
                <td className="p-3">{new Date(event.event_date).toLocaleDateString()}{event.event_time && ` ${event.event_time}`}</td>
                <td className="p-3">{event.location || '—'}</td>
                <td className="p-3">{event.requires_registration ? 'Required' : 'Open'}</td>
                <td className="p-3">
                  <Link href={`/admin/events/${event.id}`} className="text-primary hover:underline">Manage</Link>
                </td>
              </tr>
            ))}
            {(events ?? []).length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No events yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
