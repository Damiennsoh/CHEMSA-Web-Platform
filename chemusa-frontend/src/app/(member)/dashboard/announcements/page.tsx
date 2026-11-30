import { createClient } from '@/lib/supabase/server';
import type { Announcement } from '@/types/database';

export default async function MemberAnnouncementsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  const announcements = (data ?? []) as Announcement[];
  const categories = Array.from(new Set(announcements.map((a) => a.category)));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Announcements</h1>
      {announcements.length === 0 && (
        <p className="text-gray-500">No announcements yet.</p>
      )}
      {categories.map((category) => (
        <section key={category} className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-primary border-b pb-2">{category}</h2>
          <div className="space-y-3">
            {announcements.filter((a) => a.category === category).map((a) => (
              <article key={a.id} className="bg-white p-4 rounded-lg shadow-sm border">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{a.title}</h3>
                  <time className="text-xs text-gray-400">{new Date(a.created_at).toLocaleDateString()}</time>
                </div>
                <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{a.content}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
