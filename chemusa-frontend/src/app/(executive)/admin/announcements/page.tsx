import { Bell } from "lucide-react";

export default function AdminAnnouncementsPage() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">Communications</p>
      <h1 className="text-2xl font-semibold tracking-tight">Announcements</h1>
      <p className="max-w-xl text-sm leading-6 text-gray-500">
        Keep members informed with news, events, and important association updates.
      </p>
      <div className="mt-5 flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-10 text-center">
        <span className="mb-3 grid size-11 place-items-center rounded-xl bg-gray-100 text-primary"><Bell aria-hidden="true" size={20} /></span>
        <h2 className="text-base font-semibold">No announcements yet</h2>
        <p className="mt-1 max-w-sm text-sm text-gray-500">Published announcements will appear here for the CHEMUSA community.</p>
      </div>
    </section>
  );
}
