export function EnvironmentBadge() {
  const isDev = import.meta.env.DEV;

  return (
    <div
      className={`pointer-events-none fixed left-1/2 top-0 z-50 -translate-x-1/2 rounded-b-lg px-4 py-1 text-[10px] font-bold tracking-widest text-white shadow-md transition-opacity hover:opacity-10 ${
        isDev ? 'bg-amber-500' : 'bg-emerald-600'
      }`}
    >
      {isDev ? 'DEVELOPMENT' : 'PRODUCTION'}
    </div>
  );
}
