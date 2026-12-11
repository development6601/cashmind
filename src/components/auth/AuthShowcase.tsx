/** Shared right-panel visual for auth pages — rendered once via AuthShell. */
export function AuthShowcase({
  headline = "Effortlessly manage your team and finances.",
  subtext = "Log in to access your finance workspace and keep collections, books, and cash flow in one place.",
}: {
  headline?: string;
  subtext?: string;
}) {
  return (
    <aside className="relative flex h-full min-h-[560px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy via-navy-soft to-[#0d3d4a] p-8 text-white xl:p-10">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-10 top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="absolute bottom-24 -left-20 h-64 w-64 rounded-full bg-teal/20 blur-3xl" />
        <div className="absolute right-10 top-1/3 h-40 w-40 rounded-full bg-teal-soft/10 blur-2xl" />
        <svg className="absolute inset-0 h-full w-full opacity-[0.12]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="auth-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M48 0H0V48" fill="none" stroke="white" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#auth-grid)" />
        </svg>
      </div>

      <div className="relative z-10 max-w-md">
        <h2 className="font-display text-3xl font-bold leading-tight tracking-tight xl:text-[2.15rem]">
          {headline}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-white/75 xl:text-[15px]">{subtext}</p>
      </div>

      <div className="relative z-10 mt-6 flex flex-1 items-end justify-center pb-1">
        <DashboardPreview />
      </div>
    </aside>
  );
}

function DashboardPreview() {
  return (
    <div className="w-full max-w-[440px]">
      <div className="rounded-2xl border border-white/15 bg-white p-3.5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.45)]">
        <div className="mb-3 flex items-center justify-between px-1">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Overview</p>
            <p className="font-display text-sm font-bold text-navy">Finance dashboard</p>
          </div>
          <span className="rounded-full bg-mist px-2.5 py-1 text-[10px] font-semibold text-teal-deep">Live</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <MetricCard label="Total collected" value="₹18.9L" delta="+12.4%" />
          <MetricCard label="Outstanding" value="₹2.56L" delta="-4.1%" positive={false} />
        </div>

        <div className="mt-2.5 grid grid-cols-[1.35fr_1fr] gap-2.5">
          <div className="rounded-xl bg-mist/80 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Cash performance</p>
            <svg viewBox="0 0 180 64" className="mt-2 h-14 w-full" aria-hidden>
              <defs>
                <linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2e8b9a" />
                  <stop offset="100%" stopColor="#2e8b9a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 48 C20 46, 28 30, 45 34 S70 52, 90 28 S120 10, 140 22 S160 40, 180 18"
                fill="none"
                stroke="#2e8b9a"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M0 48 C20 46, 28 30, 45 34 S70 52, 90 28 S120 10, 140 22 S160 40, 180 18 V64 H0 Z"
                fill="url(#cashFill)"
                opacity="0.35"
              />
            </svg>
          </div>

          <div className="rounded-xl bg-mist/80 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Collections</p>
            <div className="mt-2 flex h-14 items-end gap-1.5">
              {[40, 62, 48, 78, 56, 88, 70].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm bg-gradient-to-t from-navy to-teal"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-[0.9fr_1.1fr] gap-2.5">
          <div className="flex flex-col items-center justify-center rounded-xl bg-mist/80 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Health score</p>
            <div className="relative mt-2 grid h-16 w-16 place-items-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                <circle cx="18" cy="18" r="14" fill="none" stroke="#d2e1e8" strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#2e8b9a"
                  strokeWidth="3.5"
                  strokeDasharray="68 88"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-display text-sm font-bold text-navy">86</span>
            </div>
          </div>

          <div className="rounded-xl bg-mist/80 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Recent activity</p>
            <ul className="mt-2 space-y-1.5">
              {[
                { name: "Nova Retail", amount: "₹42,000" },
                { name: "Orbit Labs", amount: "₹18,500" },
                { name: "Cedar Co.", amount: "₹9,240" },
              ].map((row) => (
                <li key={row.name} className="flex items-center justify-between text-[10px]">
                  <span className="font-medium text-navy">{row.name}</span>
                  <span className="tabular-nums text-slate-500">{row.amount}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  delta,
  positive = true,
}: {
  label: string;
  value: string;
  delta: string;
  positive?: boolean;
}) {
  return (
    <div className="rounded-xl bg-mist/80 p-3">
      <p className="text-[10px] font-semibold text-slate-500">{label}</p>
      <p className="mt-1 font-display text-lg font-bold tabular-nums text-navy">{value}</p>
      <p className={`mt-0.5 text-[10px] font-semibold ${positive ? "text-teal-deep" : "text-rose-500"}`}>
        {delta} this month
      </p>
    </div>
  );
}
