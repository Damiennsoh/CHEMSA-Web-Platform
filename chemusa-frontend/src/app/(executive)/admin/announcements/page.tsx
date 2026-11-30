import AnnouncementForm from '@/components/forms/AnnouncementForm';
import { createClient } from '@/lib/supabase/server';

export default async function AdminAnnouncementsPage() {
  const supabase = await createClient();
  const { data: announcements } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Communication Hub</h1>
      <AnnouncementForm />

      <h2 className="text-xl font-bold mt-10 mb-4">Published Announcements</h2>
      <div className="bg-white rounded-lg shadow-md divide-y">
        {(announcements ?? []).map((a) => (
          <div key={a.id} className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{a.title}</h3>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{a.category}</span>
            </div>
            <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{a.content}</p>
            <p className="text-xs text-gray-400 mt-2">
              {new Date(a.created_at).toLocaleDateString()}{a.is_public ? ' · Public' : ' · Members only'}
            </p>
          </div>
        ))}
        {(announcements ?? []).length === 0 && (
          <p className="p-6 text-center text-gray-500">No announcements published yet.</p>
        )}
      </div>
    </div>
  );
}
