import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bell, BookOpen, CalendarDays, FlaskConical, Users } from "lucide-react";
import { InstallAppButton } from "@/components/InstallAppButton";

const quickLinks = [
  { label: "Events", detail: "See what’s coming up", href: "/dashboard/events", icon: CalendarDays },
  { label: "Announcements", detail: "News from CHEMUSA", href: "/dashboard/announcements", icon: Bell },
  { label: "Resources", detail: "Notes and documents", href: "/dashboard/documents", icon: BookOpen },
];

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[#f5f7f4]">
      <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-5 pb-10 sm:px-8 lg:px-12">
        <header className="flex h-[76px] items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="CHEMUSA home">
            <Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={44} height={44} className="size-11 rounded-2xl object-cover shadow-sm" priority />
            <span className="leading-tight"><span className="block text-sm font-extrabold tracking-[0.16em] text-[#075c4d]">CHEMUSA</span><span className="text-xs text-[#68736e]">University of Liberia</span></span>
          </Link>
          <div className="flex items-center gap-2"><InstallAppButton /><Link href="/login" className="rounded-full border border-[#d9e1db] bg-white px-3 py-2.5 text-sm font-semibold text-[#075c4d] transition hover:border-[#075c4d] sm:px-4">Sign in</Link></div>
        </header>

        <section className="relative mt-5 overflow-hidden rounded-[2rem] bg-[#075c4d] px-6 py-9 text-white sm:mt-9 sm:px-10 sm:py-12 lg:px-14 lg:py-16">
          <div aria-hidden="true" className="absolute -right-16 -top-20 hidden size-64 rounded-full border border-white/10 sm:block sm:right-4 sm:top-[-9rem] sm:size-[28rem]" />
          <div aria-hidden="true" className="absolute -right-5 top-12 hidden size-40 rounded-full border border-white/10 sm:block sm:right-24 sm:top-16 sm:size-64" />
          <div className="relative max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d1edc0]"><span className="size-1.5 rounded-full bg-[#b6dc8b]" /> STUDENT COMMUNITY PORTAL</div>
            <h1 className="max-w-xl text-[2.55rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">Curiosity brings us <span className="text-[#c4e69e]">together.</span></h1>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/75 sm:mt-5 sm:text-lg">A home for chemistry students to connect, learn, and make an impact at the University of Liberia.</p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row">
              <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#c4e69e] px-5 text-sm font-bold text-[#153b2e] transition hover:bg-[#d7f1b9]">Join the community <ArrowRight aria-hidden="true" size={17} /></Link>
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/25 px-5 text-sm font-semibold text-white transition hover:bg-white/10">Member sign in</Link>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-7 sm:mt-10 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.19em] text-[#718078]">Your community, at a glance</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#14211d] sm:text-3xl">Everything CHEMUSA, in one place.</h2>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[#e5e9e4] bg-white p-4 sm:p-5"><Users aria-hidden="true" className="text-[#075c4d]" size={20} /><p className="mt-3 text-sm font-semibold text-[#14211d]">Student-first</p><p className="mt-1 text-xs leading-5 text-[#68736e]">A stronger chemistry community</p></div>
              <div className="rounded-2xl border border-[#e5e9e4] bg-white p-4 sm:p-5"><BookOpen aria-hidden="true" className="text-[#075c4d]" size={20} /><p className="mt-3 text-sm font-semibold text-[#14211d]">Always connected</p><p className="mt-1 text-xs leading-5 text-[#68736e]">Updates, events, and resources</p></div>
            </div>
          </div>
          <div className="rounded-[1.75rem] border border-[#e5e9e4] bg-white p-5 shadow-[0_12px_42px_-34px_rgba(20,33,29,0.32)] sm:p-7">
            <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#718078]">Explore</p><h2 className="mt-1 text-xl font-semibold text-[#14211d]">Your student hub</h2></div><span className="grid size-10 place-items-center rounded-xl bg-[#edf5e8] text-[#075c4d]"><FlaskConical aria-hidden="true" size={19} /></span></div>
            <div className="divide-y divide-[#edf0ec]">
              {quickLinks.map(({ label, detail, href, icon: Icon }) => <Link key={label} href={href} className="group flex min-h-[72px] items-center gap-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f2f6f0] text-[#075c4d]"><Icon aria-hidden="true" size={19} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#14211d]">{label}</span><span className="mt-0.5 block text-xs text-[#68736e]">{detail}</span></span>
                <ArrowRight aria-hidden="true" className="text-[#9aa59e] transition group-hover:translate-x-1 group-hover:text-[#075c4d]" size={18} />
              </Link>)}
            </div>
          </div>
        </section>
        <footer className="mt-auto pt-8 text-center text-xs text-[#818c85]">Chemistry University Students Association · University of Liberia</footer>
      </div>
    </main>
  );
}
