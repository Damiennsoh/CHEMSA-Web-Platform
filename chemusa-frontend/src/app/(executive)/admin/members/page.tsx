'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Member, MembershipStatus, MemberRole, AcademicLevel } from '@/types/database';
import { toast } from '@/lib/toast';

const LEVELS: AcademicLevel[] = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
const STATUSES: MembershipStatus[] = ['pending', 'active', 'inactive'];

interface EditState {
  student_id: string;
  academic_level: string;
  year_of_admission: string;
  committee_role: string;
  status: MembershipStatus;
}

interface ImportResult { email: string; status: string; temp_password?: string; error?: string }

export default function MembersAdminPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<ImportResult[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  useEffect(() => {
    fetchMembers();
    fetchOwnRole();
  }, []);

  const fetchOwnRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('members').select('role, status').eq('id', user.id).single();
    setIsAdmin(data?.status === 'active' && data?.role === 'admin');
  };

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
      toast.success(`Member ${newStatus === 'active' ? 'approved' : 'deactivated'}`);
    } else {
      toast.error(`Failed to update status: ${error.message}`);
    }
  };

  const updateRole = async (id: string, newRole: MemberRole) => {
    const { error } = await supabase.from('members').update({ role: newRole }).eq('id', id);
    if (!error) {
      setMembers(members.map(m => m.id === id ? { ...m, role: newRole } : m));
      toast.success('Role updated');
    } else {
      toast.error(`Failed to update role: ${error.message}`);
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
      toast.error(`Failed to save: ${error.message}`);
      return;
    }
    toast.success('Member updated');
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

  const importCsv = async (file?: File) => {
    if (!file) return;
    setImporting(true);
    setImportResults(null);
    const csv = await file.text();
    const res = await fetch('/api/admin/import-members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv }),
    });
    const data = await res.json();
    setImportResults(data.results ?? [{ email: '-', status: 'error', error: data.error || 'Import failed' }]);
    const created = (data.results ?? []).filter((r: ImportResult) => r.status === 'created' || r.status === 'partial').length;
    if (created > 0) toast.success(`Imported ${created} member(s)`);
    else toast.error(data.error || 'No members were imported');
    setImporting(false);
    fetchMembers();
    if (fileRef.current) fileRef.current.value = '';
  };

  const downloadTemplate = () => {
    const csv = 'full_name,email,student_id,academic_level,year_of_admission,phone,committee_role,status,role\nJane Doe,jane@example.com,CHEM2022-001,Junior,2022,+23177000000,Treasurer,active,member';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'member-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div>Loading members...</div>;

  const inputCls = 'w-full text-sm border rounded p-1.5';

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-bold text-gray-800">Member Management</h2>
        <div className="flex gap-2">
          <button onClick={downloadTemplate} className="border border-gray-300 px-3 py-1.5 rounded text-sm hover:bg-gray-50">
            CSV Template
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => importCsv(e.target.files?.[0])} />
          {isAdmin && (
            <button
              onClick={() => fileRef.current?.click()}
              disabled={importing}
              className="bg-primary text-white px-3 py-1.5 rounded text-sm hover:bg-secondary disabled:opacity-50"
            >
              {importing ? 'Importing...' : 'Import CSV'}
            </button>
          )}
          <a href="/api/admin/export-members" className="border border-gray-300 px-3 py-1.5 rounded text-sm hover:bg-gray-50">
            Export Backup
          </a>
        </div>
      </div>

      {importResults && (
        <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm max-h-48 overflow-y-auto">
          <p className="font-semibold mb-2">Import results ({importResults.filter((r) => r.status === 'created' || r.status === 'partial').length} created):</p>
          {importResults.map((r, i) => (
            <p key={i} className={r.status === 'created' || r.status === 'partial' ? 'text-green-700' : 'text-red-600'}>
              {r.email}: {r.status}{r.temp_password ? ` — temp password: ${r.temp_password}` : ''}{r.error ? ` (${r.error})` : ''}
            </p>
          ))}
          <p className="text-xs text-gray-500 mt-2">Save temp passwords now — they are shown only once. Members can also use password reset.</p>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3">Name</th>
              <th className="p-3">Student ID</th>
              <th className="p-3">Email</th>
              <th className="p-3">Level</th>
              <th className="p-3">Status</th>
              {isAdmin && <th className="p-3">Role</th>}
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
                  {isAdmin && (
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
                  )}
                  <td className="p-3">
                    <div className="flex gap-2">
                      {isAdmin && member.status === 'pending' && (
                        <button
                          onClick={() => updateStatus(member.id, 'active')}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                          Approve
                        </button>
                      )}
                      {isAdmin && member.status === 'active' && (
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
                    <td colSpan={isAdmin ? 7 : 6} className="p-4">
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
                        {isAdmin && (
                          <label className="text-xs font-medium text-gray-600">Status
                            <select className={inputCls} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as MembershipStatus })}>
                              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </label>
                        )}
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
