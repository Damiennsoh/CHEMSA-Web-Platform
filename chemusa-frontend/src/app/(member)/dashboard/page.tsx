import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, CircleDollarSign, FlaskConical } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFinancialSummary, getTransactions, formatCents } from "@/lib/data/finance";

export default async function MemberDashboard() {
  const supabase = await createClient();
  const today = new Date().toISOString().split('T')[0];
  const { data: { user } } = await supabase.auth.getUser();
  const { data: member } = user
    ? await supabase.from('members').select('role, status').eq('id', user.id).single()
    : { data: null };
  const isOfficer = member?.status === 'active' && (member.role === 'officer' || member.role === 'admin');

  const [{ count: upcomingEvents }, { count: announcements }, myTransactions, summary] = await Promise.all([
    supabase.from('events').select('id', { count: 'exact', head: true }).gte('event_date', today),
    supabase.from('announcements').select('id', { count: 'exact', head: true }),
    user ? getTransactions(user.id) : Promise.resolve([]),
    isOfficer ? getFinancialSummary() : Promise.resolve(null),
  ]);

  const totalContributions = myTransactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + Number(transaction.amount), 0);
  const associationBalance = summary?.current_balance ?? 0;

  const overview = [
    {
      label: isOfficer ? "Association balance" : "My contributions",
      value: formatCents(isOfficer ? associationBalance : totalContributions),
      caption: isOfficer ? "CHEMUSA-wide balance" : "Total contributions recorded against your name",
      icon: CircleDollarSign,
    },
    { label: "Upcoming events", value: String(upcomingEvents ?? 0), caption: upcomingEvents ? "View what's scheduled" : "Nothing scheduled yet", icon: CalendarDays },
    { label: "Announcements", value: String(announcements ?? 0), caption: "Latest association updates", icon: Bell },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#758079]">Your CHEMUSA</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#14211d] sm:text-3xl">Member overview</h1><p className="mt-2 text-sm text-[#68736e]">A quick look at your student community.</p></div>
        <Link href="/dashboard/events" className="hidden items-center gap-2 text-sm font-semibold text-[#075c4d] sm:inline-flex">Explore events <ArrowRight aria-hidden="true" size={16} /></Link>
      </div>
      <section aria-label="Member account summary" className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {overview.map(({ label, value, caption, icon: Icon }) => <article key={label} className="rounded-2xl border border-[#e5e9e4] bg-white p-5 shadow-[0_8px_30px_-28px_rgba(20,33,29,0.3)] sm:p-6">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-[#68736e]">{label}</p><span className="grid size-10 place-items-center rounded-xl bg-[#edf5e8] text-[#075c4d]"><Icon aria-hidden="true" size={19} /></span></div>
          <p className="mt-5 text-3xl font-semibold tracking-tight text-[#14211d]">{value}</p><p className="mt-1 text-xs text-[#89938d]">{caption}</p>
        </article>)}
      </section>
      <section className="mt-5 rounded-2xl bg-[#075c4d] p-5 text-white sm:mt-7 sm:flex sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"><FlaskConical aria-hidden="true" size={20} /></span><div><h2 className="font-semibold">Welcome to your member space</h2><p className="mt-1 max-w-lg text-sm leading-6 text-white/70">Find upcoming activities, student resources, and the latest news from your association.</p></div></div>
        <Link href="/dashboard/announcements" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#075c4d] sm:mt-0">View updates <ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    </div>
  );
}
