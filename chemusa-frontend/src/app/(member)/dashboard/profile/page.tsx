import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ProfileForm from '@/components/profile/ProfileForm';
import type { Member } from '@/types/database';

export default async function MemberProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: member } = await supabase.from('members').select('*').eq('id', user.id).single();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Profile</h1>
      {member ? (
        <ProfileForm member={member as Member} />
      ) : (
        <p className="text-gray-500">No member record found for your account.</p>
      )}
    </div>
  );
}
