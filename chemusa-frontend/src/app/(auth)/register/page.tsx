'use client';
import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from '@/lib/toast';

const ACADEMIC_LEVELS = ['Freshman', 'Sophomore', 'Junior', 'Senior'];

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [academicLevel, setAcademicLevel] = useState('');
  const [yearOfAdmission, setYearOfAdmission] = useState('');
  const hasSupabaseConfig = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = hasSupabaseConfig ? createClient() : null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: {
          full_name: fullName,
          student_id: studentId,
          academic_level: academicLevel,
          year_of_admission: yearOfAdmission ? parseInt(yearOfAdmission, 10) : null,
        },
      },
    });
    if (!error) toast.success('Registration successful! Please check your email or wait for admin approval.');
    else toast.error(error.message);
  };

  const inputCls = "mb-4 min-h-12 w-full rounded-xl border border-gray-300 px-3 disabled:opacity-50";

  return (
    <div className="flex min-h-screen items-center justify-center py-10">
      <form onSubmit={handleRegister} className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-lg sm:p-8">
        <div className="mb-4 flex justify-center"><Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={64} height={64} className="size-16 rounded-2xl object-cover" priority /></div>
        <h2 className="mb-2 text-center text-2xl font-bold text-primary">CHEMUSA Registration</h2>
        <p className="mb-6 text-center text-sm text-gray-500">Join the chemistry student community.</p>
        {!hasSupabaseConfig && <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">Account registration is unavailable because authentication has not been configured for this project.</p>}

        <label htmlFor="full-name" className="mb-1.5 block text-sm font-medium">Full name</label>
        <input id="full-name" type="text" autoComplete="name" placeholder="Your full name" value={fullName} onChange={e => setFullName(e.target.value)} className={inputCls} required disabled={!hasSupabaseConfig} />

        <label htmlFor="student-id" className="mb-1.5 block text-sm font-medium">Student ID</label>
        <input id="student-id" type="text" placeholder="e.g. CHEM2021-001" value={studentId} onChange={e => setStudentId(e.target.value)} className={inputCls} required disabled={!hasSupabaseConfig} />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="academic-level" className="mb-1.5 block text-sm font-medium">Academic level</label>
            <select id="academic-level" value={academicLevel} onChange={e => setAcademicLevel(e.target.value)} className={inputCls} required disabled={!hasSupabaseConfig}>
              <option value="">Select</option>
              {ACADEMIC_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="year-of-admission" className="mb-1.5 block text-sm font-medium">Year admitted</label>
            <input id="year-of-admission" type="number" min="2000" max="2100" placeholder="e.g. 2023" value={yearOfAdmission} onChange={e => setYearOfAdmission(e.target.value)} className={inputCls} required disabled={!hasSupabaseConfig} />
          </div>
        </div>

        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} required disabled={!hasSupabaseConfig} />
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
        <input id="password" type="password" autoComplete="new-password" placeholder="Create a password" value={password} onChange={e => setPassword(e.target.value)} className={`${inputCls} mb-6`} required disabled={!hasSupabaseConfig} />
        <button type="submit" disabled={!hasSupabaseConfig} className="min-h-12 w-full rounded-xl bg-primary font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50">Register</button>
        <p className="mt-5 text-center text-sm">Already a member? <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">Login here</Link></p>
      </form>
    </div>
  );
}
