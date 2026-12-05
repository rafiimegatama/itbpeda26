export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-7 w-64 animate-pulse rounded bg-[var(--surface)]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-[var(--surface)]" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl bg-[var(--surface)]" />
    </div>
  );
}
