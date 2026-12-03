export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2.5">
        <div className="h-3 w-24 animate-pulse rounded-md bg-panel-soft" />
        <div className="h-7 w-2/3 max-w-sm animate-pulse rounded-md bg-panel-soft" />
        <div className="h-4 w-full max-w-lg animate-pulse rounded-md bg-panel-soft" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-44 animate-pulse rounded-xl border border-line bg-panel-soft/70" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-xl border border-line bg-panel-soft/70" />
    </div>
  );
}
