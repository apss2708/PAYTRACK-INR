export default function LoadingSkeleton() {
  return (
    <div className="surface-soft rounded-3xl p-6 animate-pulse">
      <div className="h-6 w-40 rounded-full bg-[var(--skeleton)]" />
      <div className="mt-4 h-4 w-3/4 rounded-full bg-[var(--skeleton)]" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="h-16 rounded-2xl bg-[var(--skeleton)]" />
        <div className="h-16 rounded-2xl bg-[var(--skeleton)]" />
        <div className="h-16 rounded-2xl bg-[var(--skeleton)]" />
        <div className="h-16 rounded-2xl bg-[var(--skeleton)]" />
      </div>
    </div>
  );
}
