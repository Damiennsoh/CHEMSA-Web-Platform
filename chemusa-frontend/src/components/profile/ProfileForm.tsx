'use client';

import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import LogoutButton from '@/components/auth/LogoutButton';
import type { Member } from '@/types/database';

const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ACADEMIC_LEVELS = ['Freshman', 'Sophomore', 'Junior', 'Senior'];

export default function ProfileForm({ member }: { member: Member }) {
  const [fullName, setFullName] = useState(member.full_name);
  const [phone, setPhone] = useState(member.phone ?? '');
  const [academicLevel, setAcademicLevel] = useState<string>(member.academic_level ?? '');
  const [yearOfAdmission, setYearOfAdmission] = useState(member.year_of_admission?.toString() ?? '');
  const [avatarUrl, setAvatarUrl] = useState(member.avatar_url);
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const { error } = await supabase
      .from('members')
      .update({
        full_name: fullName,
        phone,
        academic_level: academicLevel || null,
        year_of_admission: yearOfAdmission ? parseInt(yearOfAdmission, 10) : null,
      })
      .eq('id', member.id);
    setMessage(error ? `Error: ${error.message}` : 'Profile updated.');
    setLoading(false);
    router.refresh();
  };

  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    setMessage('');
    if (file.size > MAX_AVATAR_SIZE) return setMessage('Image must be 5 MB or smaller.');
    if (!allowedTypes.has(file.type)) return setMessage('Use a JPG, PNG, or WebP image.');

    setAvatarLoading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
    const path = `${member.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: true });
    if (uploadError) {
      setMessage(`Avatar upload failed: ${uploadError.message}`);
      setAvatarLoading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
    const { error: updateError } = await supabase
      .from('members')
      .update({ avatar_url: publicUrl })
      .eq('id', member.id);

    if (updateError) {
      setMessage(`Avatar uploaded but profile update failed: ${updateError.message}`);
    } else {
      setAvatarUrl(publicUrl);
      setMessage('Profile picture updated.');
      router.refresh();
    }
    setAvatarLoading(false);
  };

  const fields: [string, string][] = [
    ['Student ID', member.student_id || 'N/A'],
    ['Email', member.email],
    ['Membership status', member.status],
    ['Committee role', member.committee_role || 'Member'],
    ['Access role', member.role],
  ];

  return (
    <div className="max-w-xl space-y-6">
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-lg font-semibold mb-4">Profile Picture</h2>
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="Profile" className="size-20 rounded-full object-cover border" />
          ) : (
            <div className="size-20 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-bold text-gray-500">
              {fullName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={avatarLoading}
              className="bg-primary text-white px-4 py-2 rounded text-sm hover:bg-secondary disabled:opacity-50"
            >
              {avatarLoading ? 'Uploading...' : 'Change Photo'}
            </button>
            <p className="text-xs text-gray-400 mt-2">JPG, PNG or WebP · max 5 MB</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-lg font-semibold mb-4">Profile Details</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 mb-6">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase text-gray-400">{label}</dt>
              <dd className="mt-1 text-sm text-gray-800">{value}</dd>
            </div>
          ))}
        </dl>

        <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
        <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-2 border rounded mb-4" required />

        <label className="block text-sm font-medium text-gray-700 mb-1">Phone (contact)</label>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full p-2 border rounded mb-4" placeholder="+231 ..." />

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Academic level</label>
            <select value={academicLevel} onChange={(e) => setAcademicLevel(e.target.value)} className="w-full p-2 border rounded">
              <option value="">Select</option>
              {ACADEMIC_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Year admitted</label>
            <input type="number" min="2000" max="2100" value={yearOfAdmission} onChange={(e) => setYearOfAdmission(e.target.value)} className="w-full p-2 border rounded" />
          </div>
        </div>
        <p className="text-xs text-gray-400 mb-4">Student ID, status, and roles can only be changed by officers.</p>

        {message && <p className={`mb-4 text-sm ${message.includes('Error') || message.includes('failed') ? 'text-red-600' : 'text-green-600'}`}>{message}</p>}
        <button type="submit" disabled={loading} className="bg-primary text-white px-6 py-2 rounded hover:bg-secondary disabled:opacity-50">
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-lg font-semibold mb-2">Session</h2>
        <LogoutButton />
      </div>
    </div>
  );
}
