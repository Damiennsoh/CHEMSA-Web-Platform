'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Member, MembershipStatus, MemberRole } from '@/types/database';

export default function MembersAdminPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: false });
    if (!error && data) setMembers(data as Member[]);
    setLoading(false);
  };

  const updateStatus = async (id: string, newStatus: MembershipStatus) => {
    const { error } = await supabase.from('members').update({ status: newStatus }).eq('id', id);
    if (!error) {
      setMembers(members.map(m => m.id === id ? { ...m, status: newStatus } : m));
    } else {
      alert('Failed to update status');
    }
  };

  const updateRole = async (id: string, newRole: MemberRole) => {
    const { error } = await supabase.from('members').update({ role: newRole }).eq('id', id);
    if (!error) {
      setMembers(members.map(m => m.id === id ? { ...m, role: newRole } : m));
    } else {
      alert('Failed to update role');
    }
  };

  if (loading) return <div>Loading members...</div>;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4 text-gray-800">Member Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Name</th>
              <th className="p-3">Student ID</th>
              <th className="p-3">Email</th>
              <th className="p-3">Level</th>
              <th className="p-3">Status</th>
              <th className="p-3">Role</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{member.full_name}</td>
                <td className="p-3">{member.student_id || 'N/A'}</td>
                <td className="p-3">{member.email}</td>
                <td className="p-3">{member.academic_level || 'N/A'}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${
                    member.status === 'active' ? 'bg-green-100 text-green-800' :
                    member.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {member.status}
                  </span>
                </td>
                <td className="p-3">
                  <select
                    value={member.role}
                    onChange={(e) => updateRole(member.id, e.target.value as MemberRole)}
                    className="text-xs border rounded p-1"
                  >
                    <option value="member">Member</option>
                    <option value="officer">Officer</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="p-3 flex gap-2">
                  {member.status === 'pending' && (
                    <button
                      onClick={() => updateStatus(member.id, 'active')}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                    >
                      Approve
                    </button>
                  )}
                  {member.status === 'active' && (
                    <button
                      onClick={() => updateStatus(member.id, 'inactive')}
                      className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                    >
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
