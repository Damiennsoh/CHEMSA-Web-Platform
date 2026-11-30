type SectionPlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function SectionPlaceholder({ eyebrow, title, description }: SectionPlaceholderProps) {
  return (
    <section aria-labelledby="section-title" className="mx-auto flex min-h-[50vh] w-full max-w-5xl flex-col justify-center gap-3 px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">{eyebrow}</p>
      <h1 id="section-title" className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">{title}</h1>
      <p className="max-w-2xl text-sm leading-6 text-gray-600">{description}</p>
      <div className="mt-3 rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-6 text-sm leading-6 text-gray-600">
        This section is ready for CHEMUSA content. No sample records are being shown.
      </div>
    </section>
  );
}
