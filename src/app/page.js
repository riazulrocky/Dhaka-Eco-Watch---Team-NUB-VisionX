import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10 md:px-6">
      <main className="w-full max-w-6xl overflow-hidden rounded-3xl border border-emerald-200 bg-white/85 shadow-2xl backdrop-blur">
        <section className="grid gap-6 bg-[radial-gradient(circle_at_top_right,_#ccfbf1,_transparent_52%),linear-gradient(145deg,#0f766e_0%,#155e75_35%,#0f172a_100%)] px-6 py-14 text-white md:grid-cols-[1.2fr_1fr] md:px-10">
          <div className="space-y-6">
            <p className="inline-flex rounded-full border border-emerald-200/40 bg-emerald-200/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-50">
              Hackathon MVP
            </p>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">Dhaka EcoWatch</h1>
            <p className="max-w-2xl text-base text-emerald-50 md:text-lg">
              A lightweight environmental intelligence dashboard for Dhaka, Bangladesh. Explore air
              pollution, waterlogging exposure, and waste hotspot risk in one interactive map.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-300"
              >
                Open Dashboard
              </Link>
              <span className="text-sm text-emerald-100">No login required. Demo-ready in minutes.</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 self-end">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
              <p className="text-xs uppercase tracking-widest text-emerald-100">Coverage</p>
              <p className="mt-2 text-3xl font-bold">10</p>
              <p className="text-sm text-emerald-100">Key Dhaka Areas</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
              <p className="text-xs uppercase tracking-widest text-emerald-100">Signals</p>
              <p className="mt-2 text-3xl font-bold">3</p>
              <p className="text-sm text-emerald-100">Air, Water, Waste</p>
            </div>
            <div className="col-span-2 rounded-2xl border border-white/20 bg-white/10 p-4">
              <p className="text-xs uppercase tracking-widest text-emerald-100">Purpose</p>
              <p className="mt-2 text-sm text-emerald-50">
                Help city teams communicate risk quickly and compare safest versus highest-risk zones
                with a single combined environmental score.
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 bg-white px-6 py-8 md:grid-cols-3 md:px-10">
          <article className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <h2 className="font-semibold text-slate-900">Interactive Map</h2>
            <p className="mt-2 text-sm text-slate-600">
              Click any area marker to inspect AQI, water risk, waste level, and health guidance.
            </p>
          </article>
          <article className="rounded-xl border border-sky-100 bg-sky-50 p-4">
            <h2 className="font-semibold text-slate-900">Scenario Simulation</h2>
            <p className="mt-2 text-sm text-slate-600">
              Run rain or clean-up campaigns to instantly show impact on neighborhood risk.
            </p>
          </article>
          <article className="rounded-xl border border-amber-100 bg-amber-50 p-4">
            <h2 className="font-semibold text-slate-900">Decision Summary</h2>
            <p className="mt-2 text-sm text-slate-600">
              Review average AQI, high-risk count, and top safest and riskiest areas in one panel.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
