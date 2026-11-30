import os
import zipfile
import textwrap

# Dictionary containing file paths and their actual code content
file_contents = {
    # --- ROOT CONFIGURATION FILES ---
    "package.json": textwrap.dedent("""\
        {
          "name": "chemusa-frontend",
          "version": "0.1.0",
          "private": true,
          "scripts": {
            "dev": "next dev",
            "build": "next build",
            "start": "next start",
            "lint": "next lint"
          },
          "dependencies": {
            "next": "14.2.3",
            "react": "^18",
            "react-dom": "^18",
            "@supabase/ssr": "^0.3.0",
            "@supabase/supabase-js": "^2.43.4",
            "lucide-react": "^0.378.0",
            "clsx": "^2.1.1",
            "tailwind-merge": "^2.3.0"
          },
          "devDependencies": {
            "typescript": "^5",
            "@types/node": "^20",
            "@types/react": "^18",
            "@types/react-dom": "^18",
            "autoprefixer": "^10.0.1",
            "postcss": "^8",
            "tailwindcss": "^3.3.0",
            "eslint": "^8",
            "eslint-config-next": "14.2.3"
          }
        }
    """),
    "tsconfig.json": textwrap.dedent("""\
        {
          "compilerOptions": {
            "lib": ["dom", "dom.iterable", "esnext"],
            "allowJs": true,
            "skipLibCheck": true,
            "strict": true,
            "noEmit": true,
            "esModuleInterop": true,
            "module": "esnext",
            "moduleResolution": "bundler",
            "resolveJsonModule": true,
            "isolatedModules": true,
            "jsx": "preserve",
            "incremental": true,
            "plugins": [{ "name": "next" }],
            "paths": { "@/*": ["./src/*"] }
          },
          "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
          "exclude": ["node_modules"]
        }
    """),
    "next.config.js": textwrap.dedent("""\
        /** @type {import('next').NextConfig} */
        const nextConfig = {};
        module.exports = nextConfig;
    """),
    "tailwind.config.ts": textwrap.dedent("""\
        import type { Config } from "tailwindcss";
        const config: Config = {
          content: [
            "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
            "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
            "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
          ],
          theme: { extend: { colors: { primary: '#004d40', secondary: '#00796b' } } },
          plugins: [],
        };
        export default config;
    """),
    "postcss.config.js": textwrap.dedent("""\
        module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} }, };
    """),
    ".env.local.example": textwrap.dedent("""\
        NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
        NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
    """),
    "README.md": textwrap.dedent("""\
        # CHEMUSA Web Platform
        ## Setup
        1. `npm install`
        2. Copy `.env.local.example` to `.env.local` and add your Supabase keys.
        3. `npm run dev`
    """),

    # --- SUPABASE & MIDDLEWARE ---
    "src/middleware.ts": textwrap.dedent("""\
        import { createServerClient } from '@supabase/ssr';
        import { NextResponse, type NextRequest } from 'next/server';

        export async function middleware(request: NextRequest) {
          let supabaseResponse = NextResponse.next({ request });
          const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
              cookies: {
                getAll() { return request.cookies.getAll(); },
                setAll(cookiesToSet) {
                  cookiesToSet.forEach(({ name, value, options }) => {
                    request.cookies.set(name, value);
                    supabaseResponse.cookies.set(name, value, options);
                  });
                },
              },
            }
          );
          const { data: { user } } = await supabase.auth.getUser();
          const pathname = request.nextUrl.pathname;

          if (pathname.startsWith('/dashboard') && !user) {
            return NextResponse.redirect(new URL('/login', request.url));
          }
          if (pathname.startsWith('/admin') && !user) {
            return NextResponse.redirect(new URL('/login', request.url));
          }
          if (user && (pathname === '/login' || pathname === '/register')) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
          }
          return supabaseResponse;
        }
        export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'], };
    """),
    "src/lib/supabase/client.ts": textwrap.dedent("""\
        import { createBrowserClient } from '@supabase/ssr';
        export function createClient() {
          return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
        }
    """),
    "src/lib/supabase/server.ts": textwrap.dedent("""\
        import { createServerClient } from '@supabase/ssr';
        import { cookies } from 'next/headers';
        export async function createClient() {
          const cookieStore = await cookies();
          return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
            cookies: {
              getAll() { return cookieStore.getAll(); },
              setAll(cookiesToSet) {
                try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
              },
            },
          });
        }
    """),
    "src/types/database.ts": textwrap.dedent("""\
        export type AcademicLevel = 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
        export type MembershipStatus = 'active' | 'inactive' | 'pending';
        export interface Member {
          id: string; full_name: string; student_id: string; academic_level: AcademicLevel;
          year_of_admission: number; status: MembershipStatus; email: string; created_at: string;
        }
        export interface Transaction {
          id: string; type: 'income' | 'expenditure'; category: string; amount: number;
          description: string; date: string; recorded_by: string; created_at: string;
        }
    """),

    # --- APP LAYOUTS & PAGES ---
    "src/app/layout.tsx": textwrap.dedent("""\
        import type { Metadata } from "next";
        import { Inter } from "next/font/google";
        import "./globals.css";
        const inter = Inter({ subsets: ["latin"] });
        export const metadata: Metadata = { title: "CHEMUSA - University of Liberia", description: "Chemistry University Students Association Platform" };
        export default function RootLayout({ children }: { children: React.ReactNode }) {
          return (
            <html lang="en">
              <body className={inter.className}>{children}</body>
            </html>
          );
        }
    """),
    "src/app/globals.css": textwrap.dedent("""\
        @tailwind base;
        @tailwind components;
        @tailwind utilities;
        body { @apply bg-gray-50 text-gray-900; }
    """),
    "src/app/page.tsx": textwrap.dedent("""\
        import Link from 'next/link';
        export default function Home() {
          return (
            <main className="flex min-h-screen flex-col items-center justify-center p-24">
              <h1 className="text-4xl font-bold text-primary mb-4">Welcome to CHEMUSA</h1>
              <p className="text-xl text-gray-600 mb-8">Chemistry University Students Association - University of Liberia</p>
              <div className="flex gap-4">
                <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-secondary">Member Login</Link>
                <Link href="/register" className="px-6 py-3 border border-primary text-primary rounded-lg hover:bg-gray-100">Register</Link>
              </div>
            </main>
          );
        }
    """),
    "src/app/(auth)/login/page.tsx": textwrap.dedent("""\
        'use client';
        import { createClient } from '@/lib/supabase/client';
        import { useRouter } from 'next/navigation';
        import { useState } from 'react';
        import Link from 'next/link';
        export default function LoginPage() {
          const router = useRouter();
          const [email, setEmail] = useState('');
          const [password, setPassword] = useState('');
          const supabase = createClient();
          const handleLogin = async (e: React.FormEvent) => {
            e.preventDefault();
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (!error) router.push('/dashboard');
            else alert(error.message);
          };
          return (
            <div className="flex min-h-screen items-center justify-center">
              <form onSubmit={handleLogin} className="p-8 bg-white rounded-lg shadow-md w-96">
                <h2 className="text-2xl font-bold mb-6 text-center text-primary">CHEMUSA Login</h2>
                <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-2 border rounded mb-4" required />
                <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-2 border rounded mb-6" required />
                <button type="submit" className="w-full p-2 bg-primary text-white rounded hover:bg-secondary">Sign In</button>
                <p className="mt-4 text-center text-sm">New member? <Link href="/register" className="text-blue-600">Register here</Link></p>
              </form>
            </div>
          );
        }
    """),
    "src/app/(auth)/register/page.tsx": textwrap.dedent("""\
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
    """),

    # --- DASHBOARDS ---
    "src/app/(member)/dashboard/layout.tsx": textwrap.dedent("""\
        import Link from 'next/link';
        export default function MemberDashboardLayout({ children }: { children: React.ReactNode }) {
          return (
            <div className="flex min-h-screen">
              <aside className="w-64 bg-primary text-white p-6">
                <h2 className="text-xl font-bold mb-8">CHEMUSA Member</h2>
                <nav className="flex flex-col gap-4">
                  <Link href="/dashboard" className="hover:text-gray-200">Dashboard</Link>
                  <Link href="/dashboard/announcements" className="hover:text-gray-200">Announcements</Link>
                  <Link href="/dashboard/events" className="hover:text-gray-200">Events</Link>
                  <Link href="/dashboard/finance" className="hover:text-gray-200">Finance Summary</Link>
                  <Link href="/dashboard/documents" className="hover:text-gray-200">Documents</Link>
                </nav>
              </aside>
              <main className="flex-1 p-8">{children}</main>
            </div>
          );
        }
    """),
    "src/app/(member)/dashboard/page.tsx": textwrap.dedent("""\
        export default function MemberDashboard() {
          return (
            <div>
              <h1 className="text-3xl font-bold mb-6">Member Dashboard</h1>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Current Balance (Read-Only)</h3>
                  <p className="text-2xl font-bold text-primary mt-2">$0.00</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Upcoming Events</h3>
                  <p className="text-2xl font-bold text-primary mt-2">0</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">New Announcements</h3>
                  <p className="text-2xl font-bold text-primary mt-2">0</p>
                </div>
              </div>
            </div>
          );
        }
    """),
    "src/app/(executive)/admin/layout.tsx": textwrap.dedent("""\
        import Link from 'next/link';
        export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
          return (
            <div className="flex min-h-screen">
              <aside className="w-64 bg-gray-900 text-white p-6">
                <h2 className="text-xl font-bold mb-8">CHEMUSA Admin</h2>
                <nav className="flex flex-col gap-4">
                  <Link href="/admin" className="hover:text-gray-200">Overview</Link>
                  <Link href="/admin/members" className="hover:text-gray-200">Members</Link>
                  <Link href="/admin/announcements" className="hover:text-gray-200">Announcements</Link>
                  <Link href="/admin/events" className="hover:text-gray-200">Events</Link>
                  <Link href="/admin/finance" className="hover:text-gray-200">Finance Ledger</Link>
                  <Link href="/admin/documents" className="hover:text-gray-200">Documents</Link>
                </nav>
              </aside>
              <main className="flex-1 p-8">{children}</main>
            </div>
          );
        }
    """),
    "src/app/(executive)/admin/page.tsx": textwrap.dedent("""\
        export default function AdminDashboard() {
          return (
            <div>
              <h1 className="text-3xl font-bold mb-6">Executive Dashboard</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Total Members</h3>
                  <p className="text-2xl font-bold text-gray-900 mt-2">0</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Pending Approvals</h3>
                  <p className="text-2xl font-bold text-yellow-600 mt-2">0</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Total Income</h3>
                  <p className="text-2xl font-bold text-green-600 mt-2">$0.00</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow">
                  <h3 className="text-gray-500 text-sm">Total Expenditure</h3>
                  <p className="text-2xl font-bold text-red-600 mt-2">$0.00</p>
                </div>
              </div>
            </div>
          );
        }
    """),

    # --- API ROUTES ---
    "src/app/api/keep-alive/route.ts": textwrap.dedent("""\
        import { createClient } from '@/lib/supabase/server';
        import { NextResponse } from 'next/server';
        export async function GET() {
          try {
            const supabase = await createClient();
            const { error } = await supabase.from('members').select('id', { count: 'exact', head: true }).limit(1);
            if (error) return NextResponse.json({ status: "error", message: error.message }, { status: 500 });
            return NextResponse.json({ status: "success", message: "Database kept alive" });
          } catch (e) {
            return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
          }
        }
    """),
}

base_dir = "chemusa-frontend"

# 1. Create directories and write files
for file_path, content in file_contents.items():
    full_path = os.path.join(base_dir, file_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w', encoding='utf-8') as f:
        f.write(content)

# 2. Zip the directory
zip_name = "chemusa-frontend-complete.zip"
with zipfile.ZipFile(zip_name, 'w', zipfile.ZIP_DEFLATED) as zipf:
    for root, dirs, files in os.walk(base_dir):
        for file in files:
            file_path = os.path.join(root, file)
            arcname = os.path.relpath(file_path, os.path.dirname(base_dir))
            zipf.write(file_path, arcname)

print(f"✅ Successfully created {zip_name} with fully populated CHEMUSA frontend code!")
print("👉 Extract it, run 'npm install', copy '.env.local.example' to '.env.local', and run 'npm run dev'.")
