import Link from "next/link";
import Image from "next/image";
import { Bell, BookOpen, CalendarDays, Home, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/auth/LogoutButton";
import NotificationBell from "@/components/layout/NotificationBell";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: Home },
  { label: "Events", href: "/dashboard/events", icon: CalendarDays },
  { label: "Updates", href: "/dashboard/announcements", icon: Bell },
  { label: "Finance", href: "/dashboard/finance", icon: Wallet },
  { label: "Resources", href: "/dashboard/documents", icon: BookOpen },
];

const adminNavigation = { label: "Admin", href: "/admin", icon: ShieldCheck };

export default async function MemberDashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let isOfficer = false;
  let memberId: string | null = null;
  let lastAnnouncementReadAt: string | null = null;
  if (user) {
    const { data: member } = await supabase
      .from("members")
      .select("id, role, status")
      .eq("id", user.id)
      .single();
    isOfficer = member?.status === "active" && (member?.role === "officer" || member?.role === "admin");
    memberId = member?.id ?? null;
    if (memberId) {
      const { data: readState } = await supabase
        .from("members")
        .select("last_announcement_read_at")
        .eq("id", memberId)
        .single();
      lastAnnouncementReadAt = readState?.last_announcement_read_at ?? null;
    }
  }

  const nav = isOfficer ? [...navigation, adminNavigation] : navigation;
  return (
    <div className="min-h-dvh bg-[#f5f7f4] md:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#075c4d] px-5 py-7 text-white md:flex">
        <Link href="/dashboard" className="mb-10 flex items-center gap-3 rounded-xl px-2" aria-label="CHEMUSA member home">
          <Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={56} height={56} className="size-14 rounded-2xl object-cover" />
          <span><span className="block text-sm font-bold tracking-[0.14em]">CHEMUSA</span><span className="text-xs text-white/65">Student portal</span></span>
        </Link>
        <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">Workspace</p>
        <nav aria-label="Member navigation" className="flex flex-col gap-1">
          {nav.map(({ label, href, icon: Icon }, index) => <Link key={href} href={href} aria-current={index === 0 ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${index === 0 ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
            <Icon aria-hidden="true" size={18} />{label}
          </Link>)}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/15 bg-white/5 p-4"><p className="text-sm font-semibold">Stay connected</p><p className="mt-1 text-xs leading-5 text-white/65">Check back for campus updates and upcoming events.</p></div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#e6ebe6] bg-white/95 px-4 backdrop-blur sm:px-7 md:px-9">
          <Link href="/dashboard" className="flex items-center gap-2.5 md:hidden"><Image src="/icons/CHEMUSA-LOGO.jpg" alt="CHEMUSA logo" width={44} height={44} className="size-11 rounded-xl object-cover" /><span className="text-sm font-bold tracking-[0.12em] text-[#075c4d]">CHEMUSA</span></Link>
          <p className="hidden text-sm font-semibold text-[#14211d] md:block">Member workspace</p>
          <div className="flex items-center gap-2">
            {memberId && <NotificationBell memberId={memberId} lastReadAt={lastAnnouncementReadAt} />}
            <LogoutButton className="!px-3 !py-1.5 text-xs" />
            <Link href="/dashboard/profile" aria-label="Member profile" className="grid size-9 place-items-center rounded-full bg-[#edf5e8] text-[#075c4d]"><UserRound aria-hidden="true" size={18} /></Link>
          </div>
        </header>
        <main className="w-full flex-1 px-4 pb-28 pt-6 sm:px-7 sm:pt-8 md:px-9 md:pb-10">{children}</main>
      </div>

      <nav aria-label="Mobile member navigation" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e4e9e4] bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg gap-1" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
          {nav.map(({ label, href, icon: Icon }, index) => <Link key={href} href={href} aria-current={index === 0 ? "page" : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${index === 0 ? "text-[#075c4d]" : "text-[#758079]"}`}>
            <Icon aria-hidden="true" size={19} /><span>{label}</span>
          </Link>)}
        </div>
      </nav>
    </div>
  );
}
