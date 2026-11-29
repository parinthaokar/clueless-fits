// "Nothing here yet": a serif line between two rules, optional detail text and actions underneath.
export default function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 border-y border-rule px-6 py-14 text-center">
      <p className="font-serif text-[30px] leading-tight">{title}</p>
      {children && <div className="flex flex-wrap items-center justify-center gap-3 text-muted">{children}</div>}
    </div>
  );
}
