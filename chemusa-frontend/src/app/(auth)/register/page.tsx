'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const supabase = createClient();
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (!error) alert('Registration successful! Please check your email or wait for admin approval.');
    else alert(error.message);
  };
  return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleRegister} className="p-8 bg-white rounded-lg shadow-md w-96">
        <h2 className="text-2xl font-bold mb-6 text-center text-primary">CHEMUSA Registration</h2>
        <input type="text" placeholder="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full p-2 border rounded mb-4" required />
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-2 border rounded mb-4" required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-2 border rounded mb-6" required />
        <button type="submit" className="w-full p-2 bg-primary text-white rounded hover:bg-secondary">Register</button>
        <p className="mt-4 text-center text-sm">Already a member? <Link href="/login" className="text-blue-600">Login here</Link></p>
      </form>
    </div>
  );
}
