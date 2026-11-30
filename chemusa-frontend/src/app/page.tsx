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
