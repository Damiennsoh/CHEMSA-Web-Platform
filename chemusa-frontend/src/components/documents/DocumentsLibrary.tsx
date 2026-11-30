"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ArrowDownToLine, FileText, LoaderCircle, Search, ShieldCheck, Trash2, UploadCloud, X } from "lucide-react";

type Visibility = "public" | "members" | "executives";
type DocumentRecord = { id: string; title: string; file_path: string; visibility: Visibility; created_at: string };

const BUCKET = "chemusa-documents";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const allowedTypes = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/webp", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation", "text/plain",
]);
const visibilityLabel: Record<Visibility, string> = { public: "Public", members: "Members", executives: "Executives" };

export function DocumentsLibrary({ canManage = false }: { canManage?: boolean }) {
  const supabase = useMemo(() => createClient(), []);
  const inputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("members");

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("documents")
      .select("id,title,file_path,visibility,created_at")
      .order("created_at", { ascending: false });
    if (queryError) setError("We couldn’t load the document library. Please try again.");
    else setDocuments((data ?? []) as DocumentRecord[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadDocuments(); }, [loadDocuments]);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter((item) => item.title.toLowerCase().includes(query));
  }, [documents, search]);

  async function uploadFile(file?: File) {
    if (!file || !canManage) return;
    setError("");
    setNotice("");
    const cleanTitle = title.trim() || file.name.replace(/\.[^.]+$/, "");
    if (!cleanTitle) return setError("Add a title for this document.");
    if (file.size > MAX_FILE_SIZE) return setError("Files must be 20 MB or smaller.");
    if (!allowedTypes.has(file.type)) return setError("This file type isn’t supported. Upload a PDF, image, Office document, or text file.");

    setBusy(true);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError("Please sign in again before uploading.");
      setBusy(false);
      return;
    }
    const objectPath = `${authData.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      setError("The file couldn’t be uploaded. Check your access and try again.");
      setBusy(false);
      return;
    }
    const { error: recordError } = await supabase.from("documents").insert({
      title: cleanTitle,
      file_path: objectPath,
      visibility,
      uploaded_by: authData.user.id,
    });
    if (recordError) {
      await supabase.storage.from(BUCKET).remove([objectPath]);
      setError("The file was uploaded, but couldn’t be added to the library. Please try again.");
      setBusy(false);
      return;
    }
    setTitle("");
    setVisibility("members");
    if (inputRef.current) inputRef.current.value = "";
    setNotice("Document added to the library.");
    await loadDocuments();
    setBusy(false);
  }

  async function openDocument(item: DocumentRecord) {
    setError("");
    const { data, error: signedUrlError } = await supabase.storage.from(BUCKET).createSignedUrl(item.file_path, 60);
    if (signedUrlError || !data?.signedUrl) {
      setError("This file isn’t available to your account.");
      return;
    }
    window.location.assign(data.signedUrl);
  }

  async function deleteDocument(item: DocumentRecord) {
    if (!canManage || !window.confirm(`Delete “${item.title}” from the library?`)) return;
    setBusy(true);
    setError("");
    const { error: fileError } = await supabase.storage.from(BUCKET).remove([item.file_path]);
    if (fileError) {
      setError("The file could not be removed. Please try again.");
      setBusy(false);
      return;
    }
    const { error: rowError } = await supabase.from("documents").delete().eq("id", item.id);
    if (rowError) {
      setError("The file was removed, but its library entry could not be deleted. Contact an administrator.");
      setBusy(false);
      return;
    }
    setDocuments((current) => current.filter((document) => document.id !== item.id));
    setNotice("Document deleted.");
    setBusy(false);
  }

  return (
    <section className="mx-auto w-full max-w-6xl" aria-labelledby="documents-title">
      <div className="flex flex-col justify-between gap-5 border-b border-[#e4e9e4] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#718078]">{canManage ? "Administration" : "Member workspace"}</p>
          <h1 id="documents-title" className="mt-2 text-3xl font-semibold tracking-tight text-[#14211d]">{canManage ? "Documents" : "Resources"}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#68766e]">{canManage ? "Share useful documents with the CHEMUSA community and manage access by audience." : "Find the documents and reference materials shared with your CHEMUSA community."}</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#dce8db] bg-[#f1f7ee] px-3 py-1.5 text-xs font-semibold text-[#35664b] sm:self-auto">
          <ShieldCheck aria-hidden="true" size={15} /> Private file storage
        </div>
      </div>

      {error && <div role="alert" className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-[#f1d4ce] bg-[#fff6f3] px-4 py-3 text-sm text-[#963f31]"><p>{error}</p><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={17} /></button></div>}
      {notice && <div role="status" className="mt-5 rounded-xl border border-[#d4e8d7] bg-[#f3faf3] px-4 py-3 text-sm text-[#35664b]">{notice}</div>}

      {canManage && <form className="mt-6 rounded-2xl border border-[#e4e9e4] bg-white p-5 shadow-sm sm:p-6" onSubmit={(event) => { event.preventDefault(); void uploadFile(inputRef.current?.files?.[0]); }}>
        <div className="mb-5 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#eaf4ea] text-[#176b53]"><UploadCloud aria-hidden="true" size={20} /></span><div><h2 className="font-semibold text-[#18241f]">Add a document</h2><p className="mt-0.5 text-xs text-[#748078]">Up to 20 MB · PDF, images, Office files, or text</p></div></div>
        <div className="grid gap-4 md:grid-cols-[1fr_190px_1fr_auto] md:items-end">
          <label className="block text-xs font-semibold text-[#4c5c53]">Document title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="e.g. Scholarship application guide" className="mt-2 h-11 w-full rounded-xl border border-[#dce3dc] bg-white px-3 text-sm font-normal text-[#19241f] outline-none transition placeholder:text-[#a0aaa3] focus:border-[#16735a] focus:ring-2 focus:ring-[#16735a]/15" /></label>
          <label className="block text-xs font-semibold text-[#4c5c53]">Who can access?<select value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)} className="mt-2 h-11 w-full rounded-xl border border-[#dce3dc] bg-white px-3 text-sm font-normal text-[#19241f] outline-none focus:border-[#16735a] focus:ring-2 focus:ring-[#16735a]/15"><option value="public">Everyone</option><option value="members">Active members</option><option value="executives">Executives</option></select></label>
          <label className="block text-xs font-semibold text-[#4c5c53]">Choose a file<input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.pptx,.txt" className="mt-2 block h-11 w-full cursor-pointer rounded-xl border border-[#dce3dc] bg-white text-xs font-normal text-[#65736a] file:mr-3 file:h-11 file:border-0 file:bg-[#f1f5f0] file:px-3 file:text-xs file:font-semibold file:text-[#355646]" /></label>
          <button type="submit" disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#075c4d] px-4 text-sm font-semibold text-white transition hover:bg-[#064a3e] disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoaderCircle className="animate-spin" size={16} /> : <UploadCloud size={16} />} Upload</button>
        </div>
      </form>}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-lg font-semibold text-[#18241f]">Library <span className="ml-1 text-sm font-normal text-[#839087]">{documents.length}</span></h2><p className="mt-1 text-xs text-[#7a867e]">Files are only shared with audiences allowed by their access setting.</p></div>
        <label className="relative block w-full sm:w-64"><span className="sr-only">Search documents</span><Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search documents" className="h-10 w-full rounded-xl border border-[#dce3dc] bg-white pl-9 pr-3 text-sm text-[#19241f] outline-none focus:border-[#16735a] focus:ring-2 focus:ring-[#16735a]/15" /></label>
      </div>

      {loading ? <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[#e4e9e4] bg-white p-8 text-sm text-[#748078]"><LoaderCircle className="animate-spin" size={17} /> Loading documents…</div>
        : filteredDocuments.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredDocuments.map((item) => <li key={item.id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e4e9e4] bg-white p-4 shadow-sm">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#edf5ee] text-[#176b53]"><FileText aria-hidden="true" size={20} /></span>
          <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold text-[#1a2821]" title={item.title}>{item.title}</h3><div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#7c8981]"><span>{visibilityLabel[item.visibility]}</span><span aria-hidden="true">·</span><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString()}</time></div></div>
          <button type="button" onClick={() => void openDocument(item)} aria-label={`Download ${item.title}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-[#557166] transition hover:bg-[#eff6f0] hover:text-[#075c4d]"><ArrowDownToLine aria-hidden="true" size={18} /></button>
          {canManage && <button type="button" onClick={() => void deleteDocument(item)} disabled={busy} aria-label={`Delete ${item.title}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-[#8a7773] transition hover:bg-[#fff1ed] hover:text-[#a04334] disabled:opacity-50"><Trash2 aria-hidden="true" size={17} /></button>}
        </li>)}</ul>
        : <div className="mt-4 rounded-2xl border border-dashed border-[#d8e0d8] bg-white px-5 py-12 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#eff5ef] text-[#739084]"><FileText aria-hidden="true" size={22} /></span><h3 className="mt-4 text-sm font-semibold text-[#26352d]">{search ? "No matching documents" : "No documents yet"}</h3><p className="mt-1 text-sm text-[#75827a]">{search ? "Try another search term." : canManage ? "Upload the first resource to make it available here." : "Resources shared with your account will appear here."}</p></div>}
    </section>
  );
}
