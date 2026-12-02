'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from '@/lib/toast';
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const hasSupabaseConfig = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = hasSupabaseConfig ? createClient() : null;
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) router.push('/dashboard');
    else toast.error(error.message);
  };
  return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleLogin} className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-lg sm:p-8">
        <div className="mb-4 flex justify-center"><Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={64} height={64} className="size-16 rounded-2xl object-cover" priority /></div>
        <h2 className="mb-2 text-center text-2xl font-bold text-primary">CHEMUSA Login</h2>
        <p className="mb-6 text-center text-sm text-gray-500">Sign in to your student community.</p>
        {!hasSupabaseConfig && <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">Member sign-in is unavailable because authentication has not been configured for this project.</p>}
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="mb-4 min-h-12 w-full rounded-xl border border-gray-300 px-3" required disabled={!hasSupabaseConfig} />
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
        <input id="password" type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} className="mb-6 min-h-12 w-full rounded-xl border border-gray-300 px-3" required disabled={!hasSupabaseConfig} />
        <button type="submit" disabled={!hasSupabaseConfig} className="min-h-12 w-full rounded-xl bg-primary font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50">Sign In</button>
        <p className="mt-5 text-center text-sm">New member? <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">Register here</Link></p>
      </form>
    </div>
  );
}
