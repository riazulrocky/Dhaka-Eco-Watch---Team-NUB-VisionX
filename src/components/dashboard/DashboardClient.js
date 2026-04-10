"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import dhakaAreas from "@/data/dhakaAreas.json";
import RiskBadge from "@/components/dashboard/RiskBadge";
import {
  calculateEnvironmentalScore,
  sortByHighestRisk,
  sortBySafest,
  updateWasteRisk,
  updateWaterRisk,
} from "@/utils/environment";

const DhakaMap = dynamic(() => import("@/components/dashboard/DhakaMap"), {
  ssr: false,
});

const AqiChart = dynamic(() => import("@/components/dashboard/AqiChart"), {
  ssr: false,
});

const VIEW_OPTIONS = [
  { id: "air", label: "Show Air" },
  { id: "water", label: "Show Water" },
  { id: "waste", label: "Show Waste" },
  { id: "combined", label: "Show Combined" },
];

function withScore(area) {
  return {
    ...area,
    environmentalScore: calculateEnvironmentalScore(area),
  };
}

export default function DashboardClient() {
  const [areas, setAreas] = useState(() => dhakaAreas.map(withScore));
  const [viewMode, setViewMode] = useState("combined");
  const [showSafest, setShowSafest] = useState(false);
  const [showHighestRisk, setShowHighestRisk] = useState(false);
  const [selectedAreaIds, setSelectedAreaIds] = useState(() => dhakaAreas.map((area) => area.id));
  const [scenarioMessage, setScenarioMessage] = useState("");

  const safestAreas = useMemo(() => sortBySafest(areas).slice(0, 3), [areas]);
  const highestRiskAreas = useMemo(() => sortByHighestRisk(areas).slice(0, 3), [areas]);

  const displayedAreas = useMemo(() => {
    if (!showSafest && !showHighestRisk) {
      return areas;
    }

    const ids = new Set();
    if (showSafest) {
      safestAreas.forEach((area) => ids.add(area.id));
    }
    if (showHighestRisk) {
      highestRiskAreas.forEach((area) => ids.add(area.id));
    }

    return areas.filter((area) => ids.has(area.id));
  }, [areas, highestRiskAreas, safestAreas, showHighestRisk, showSafest]);

  const summary = useMemo(() => {
    const avgAqi = Math.round(areas.reduce((sum, area) => sum + area.aqi, 0) / areas.length);
    const highRiskCount = areas.filter((area) => area.environmentalScore < 45).length;

    return {
      avgAqi,
      highRiskCount,
    };
  }, [areas]);

  function toggleAreaSelection(areaId) {
    setSelectedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      }
      return [...prev, areaId];
    });
  }

  function applyScenario(type) {
    const targetIds =
      selectedAreaIds.length > 0
        ? new Set(selectedAreaIds)
        : new Set(displayedAreas.map((area) => area.id));

    let changedCount = 0;
    const nextAreas = areas.map((area) => {
      if (!targetIds.has(area.id)) {
        return area;
      }

      if (type === "rain") {
        const nextWater = updateWaterRisk(area.waterRisk);
        if (nextWater === area.waterRisk) {
          return area;
        }
        changedCount += 1;
        return withScore({ ...area, waterRisk: nextWater });
      }

      const nextWaste = updateWasteRisk(area.wasteLevel);
      if (nextWaste === area.wasteLevel) {
        return area;
      }
      changedCount += 1;
      return withScore({ ...area, wasteLevel: nextWaste });
    });

    setAreas(nextAreas);

    if (changedCount === 0) {
      setScenarioMessage(
        type === "rain"
          ? "Simulate Rain: no changes (selected areas are already at high water risk)."
          : "Clean-up Campaign: no changes (selected areas are already at low waste level).",
      );
      return;
    }

    setScenarioMessage(
      type === "rain"
        ? `Simulate Rain applied: water risk increased in ${changedCount} area(s).`
        : `Clean-up Campaign applied: waste risk reduced in ${changedCount} area(s).`,
    );
  }

  function simulateRain() {
    applyScenario("rain");
  }

  function runCleanupCampaign() {
    applyScenario("cleanup");
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      <header className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 px-6 py-6 text-white shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">Dhaka Risk Dashboard</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">Dhaka EcoWatch</h1>
        <p className="mt-2 max-w-3xl text-emerald-50">
          Real-time style environmental intelligence for a hackathon demo: air quality, waterlogging risk,
          and waste hotspot monitoring across Dhaka.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Filters</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setViewMode(option.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    viewMode === option.id
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-col gap-2 text-sm">
              <label className="inline-flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={showSafest}
                  onChange={(event) => setShowSafest(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Show Safest Areas
              </label>
              <label className="inline-flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={showHighestRisk}
                  onChange={(event) => setShowHighestRisk(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Show Highest Risk Areas
              </label>
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Summary</h2>
            <div className="mt-3 grid gap-2">
              <article className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-slate-600">Average AQI</p>
                <p className="text-2xl font-bold text-slate-900">{summary.avgAqi}</p>
              </article>
              <article className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs text-slate-600">High-Risk Areas</p>
                <p className="text-2xl font-bold text-slate-900">{summary.highRiskCount}</p>
              </article>
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Simulation Controls</h2>
            <p className="mt-2 text-xs text-slate-600">Select target areas, then trigger a scenario.</p>
            <div className="mt-2 max-h-40 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2 text-sm">
              {areas.map((area) => (
                <label key={area.id} className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedAreaIds.includes(area.id)}
                    onChange={() => toggleAreaSelection(area.id)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  {area.name}
                </label>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={simulateRain}
                className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Simulate Rain
              </button>
              <button
                type="button"
                onClick={runCleanupCampaign}
                className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Clean-up Campaign
              </button>
            </div>
            {scenarioMessage ? (
              <p className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                {scenarioMessage}
              </p>
            ) : null}
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Legend</h2>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-300 bg-emerald-100 px-2 py-1 font-semibold text-emerald-800">
                Green: Safer
              </span>
              <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-1 font-semibold text-amber-800">
                Yellow: Moderate
              </span>
              <span className="rounded-full border border-rose-300 bg-rose-100 px-2 py-1 font-semibold text-rose-800">
                Red: High Risk
              </span>
            </div>
          </section>
        </aside>

        <main className="space-y-6">
          <DhakaMap areas={displayedAreas} viewMode={viewMode} />

          <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:grid-cols-2">
            <article>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Top 3 Safest Areas</h2>
              <div className="mt-3 space-y-2">
                {safestAreas.map((area) => (
                  <div key={area.id} className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2">
                    <p className="font-semibold text-slate-900">{area.name}</p>
                    <RiskBadge score={area.environmentalScore} />
                  </div>
                ))}
              </div>
            </article>

            <article>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Top 3 Most Risky Areas</h2>
              <div className="mt-3 space-y-2">
                {highestRiskAreas.map((area) => (
                  <div key={area.id} className="flex items-center justify-between rounded-lg bg-rose-50 px-3 py-2">
                    <p className="font-semibold text-slate-900">{area.name}</p>
                    <RiskBadge score={area.environmentalScore} />
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Average AQI by Area</h2>
            <AqiChart areas={areas} />
          </section>
        </main>
      </div>
    </div>
  );
}
