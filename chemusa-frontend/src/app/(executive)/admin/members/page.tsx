'use client';

import { Fragment, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Member, MembershipStatus, MemberRole, AcademicLevel } from '@/types/database';

const LEVELS: AcademicLevel[] = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
const STATUSES: MembershipStatus[] = ['pending', 'active', 'inactive'];

interface EditState {
  student_id: string;
  academic_level: string;
  year_of_admission: string;
  committee_role: string;
  status: MembershipStatus;
}

export default function MembersAdminPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: false });
    if (!error && data) setMembers(data as Member[]);
    setLoading(false);
  };

  const startEdit = (m: Member) => {
    setEditingId(m.id);
    setEdit({
      student_id: m.student_id ?? '',
      academic_level: m.academic_level ?? '',
      year_of_admission: m.year_of_admission?.toString() ?? '',
      committee_role: m.committee_role ?? '',
      status: m.status,
    });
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

  const saveEdit = async () => {
    if (!editingId || !edit) return;
    setSaving(true);
    const { error } = await supabase.from('members').update({
      student_id: edit.student_id || null,
      academic_level: (edit.academic_level || null) as AcademicLevel | null,
      year_of_admission: edit.year_of_admission ? parseInt(edit.year_of_admission, 10) : null,
      committee_role: edit.committee_role || null,
      status: edit.status,
    }).eq('id', editingId);
    setSaving(false);
    if (error) {
      alert(`Failed to save: ${error.message}`);
      return;
    }
    setMembers(members.map(m => m.id === editingId ? {
      ...m,
      student_id: edit.student_id || '',
      academic_level: (edit.academic_level || null) as AcademicLevel,
      year_of_admission: edit.year_of_admission ? parseInt(edit.year_of_admission, 10) : null,
      committee_role: edit.committee_role || null,
      status: edit.status,
    } : m));
    setEditingId(null);
    setEdit(null);
  };

  if (loading) return <div>Loading members...</div>;

  const inputCls = 'w-full text-sm border rounded p-1.5';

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
              <Fragment key={member.id}>
                <tr className="border-b hover:bg-gray-50">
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
                  <td className="p-3">
                    <div className="flex gap-2">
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
                      <button
                        onClick={() => editingId === member.id ? setEditingId(null) : startEdit(member)}
                        className="border border-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-50"
                      >
                        {editingId === member.id ? 'Close' : 'Edit'}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === member.id && edit && (
                  <tr className="border-b bg-blue-50">
                    <td colSpan={7} className="p-4">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
                        <label className="text-xs font-medium text-gray-600">Student ID
                          <input className={inputCls} value={edit.student_id} onChange={(e) => setEdit({ ...edit, student_id: e.target.value })} />
                        </label>
                        <label className="text-xs font-medium text-gray-600">Level
                          <select className={inputCls} value={edit.academic_level} onChange={(e) => setEdit({ ...edit, academic_level: e.target.value })}>
                            <option value="">—</option>
                            {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </label>
                        <label className="text-xs font-medium text-gray-600">Year admitted
                          <input type="number" className={inputCls} value={edit.year_of_admission} onChange={(e) => setEdit({ ...edit, year_of_admission: e.target.value })} />
                        </label>
                        <label className="text-xs font-medium text-gray-600">Committee role
                          <input className={inputCls} value={edit.committee_role} onChange={(e) => setEdit({ ...edit, committee_role: e.target.value })} placeholder="e.g. Treasurer" />
                        </label>
                        <label className="text-xs font-medium text-gray-600">Status
                          <select className={inputCls} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as MembershipStatus })}>
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button onClick={saveEdit} disabled={saving} className="bg-primary text-white px-4 py-1.5 rounded text-sm hover:bg-secondary disabled:opacity-50">
                          {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button onClick={() => setEditingId(null)} className="border px-4 py-1.5 rounded text-sm hover:bg-gray-50">Cancel</button>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
