import { useMemo, useState } from "react";
import dhakaAreas from "@/data/dhakaAreas.json";
import {
  calculateEnvironmentalScore,
  sortByHighestRisk,
  sortBySafest,
  updateWasteRisk,
  updateWaterRisk,
} from "@/utils/environment";
import { LegacyAqiChart } from "@/components/legacyDashboard/LegacyAqiChart";
import { LegacyDhakaMap } from "@/components/legacyDashboard/LegacyDhakaMap";
import { LegacyRiskBadge } from "@/components/legacyDashboard/LegacyRiskBadge";

type ViewMode = "air" | "water" | "waste" | "combined";

type DhakaArea = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  aqi: number;
  waterRisk: string;
  wasteLevel: string;
  note: string;
  environmentalScore: number;
};

const VIEW_OPTIONS: Array<{ id: ViewMode; label: string }> = [
  { id: "air", label: "Show Air" },
  { id: "water", label: "Show Water" },
  { id: "waste", label: "Show Waste" },
  { id: "combined", label: "Show Combined" },
];

function withScore(area: Omit<DhakaArea, "environmentalScore">): DhakaArea {
  return {
    ...area,
    environmentalScore: calculateEnvironmentalScore(area),
  };
}

export function LegacyDashboard() {
  const [areas, setAreas] = useState<DhakaArea[]>(() =>
    (dhakaAreas as Array<Omit<DhakaArea, "environmentalScore">>).map(withScore),
  );
  const [viewMode, setViewMode] = useState<ViewMode>("combined");
  const [showSafest, setShowSafest] = useState(false);
  const [showHighestRisk, setShowHighestRisk] = useState(false);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>(() =>
    (dhakaAreas as Array<{ id: string }>).map((area) => area.id),
  );
  const [scenarioMessage, setScenarioMessage] = useState("");

  const safestAreas = useMemo(() => sortBySafest(areas).slice(0, 3), [areas]);
  const highestRiskAreas = useMemo(() => sortByHighestRisk(areas).slice(0, 3), [areas]);

  const displayedAreas = useMemo(() => {
    if (!showSafest && !showHighestRisk) {
      return areas;
    }

    const ids = new Set<string>();
    if (showSafest) {
      safestAreas.forEach((area: DhakaArea) => ids.add(area.id));
    }
    if (showHighestRisk) {
      highestRiskAreas.forEach((area: DhakaArea) => ids.add(area.id));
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

  function toggleAreaSelection(areaId: string) {
    setSelectedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      }
      return [...prev, areaId];
    });
  }

  function applyScenario(type: "rain" | "cleanup") {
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

  return (
    <div className="legacy-dashboard">
      <header className="legacy-header">
        <p>Dhaka Risk Dashboard</p>
        <h1>Previous Interactive Dashboard</h1>
        <span>Admin-only legacy view with map, simulation controls, and score summary.</span>
      </header>

      <div className="legacy-grid">
        <aside className="legacy-sidebar">
          <section>
            <h2>Filters</h2>
            <div className="legacy-buttons-grid">
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setViewMode(option.id)}
                  className={viewMode === option.id ? "legacy-btn legacy-btn-active" : "legacy-btn"}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <label className="legacy-inline-label">
              <input
                type="checkbox"
                checked={showSafest}
                onChange={(event) => setShowSafest(event.target.checked)}
              />
              Show Safest Areas
            </label>
            <label className="legacy-inline-label">
              <input
                type="checkbox"
                checked={showHighestRisk}
                onChange={(event) => setShowHighestRisk(event.target.checked)}
              />
              Show Highest Risk Areas
            </label>
          </section>

          <section>
            <h2>Summary</h2>
            <div className="legacy-summary-cards">
              <article>
                <p>Average AQI</p>
                <strong>{summary.avgAqi}</strong>
              </article>
              <article>
                <p>High-Risk Areas</p>
                <strong>{summary.highRiskCount}</strong>
              </article>
            </div>
          </section>

          <section>
            <h2>Simulation Controls</h2>
            <div className="legacy-area-list">
              {areas.map((area) => (
                <label key={area.id} className="legacy-inline-label">
                  <input
                    type="checkbox"
                    checked={selectedAreaIds.includes(area.id)}
                    onChange={() => toggleAreaSelection(area.id)}
                  />
                  {area.name}
                </label>
              ))}
            </div>
            <div className="legacy-sim-buttons">
              <button type="button" onClick={() => applyScenario("rain")}>Simulate Rain</button>
              <button type="button" onClick={() => applyScenario("cleanup")}>Clean-up Campaign</button>
            </div>
            {scenarioMessage ? <p className="status-message">{scenarioMessage}</p> : null}
          </section>
        </aside>

        <main className="legacy-main">
          <LegacyDhakaMap areas={displayedAreas} viewMode={viewMode} />

          <section className="legacy-toplists">
            <article className="panel">
              <h2>Top 3 Safest Areas</h2>
              {safestAreas.map((area: DhakaArea) => (
                <div key={area.id} className="legacy-list-row">
                  <span>{area.name}</span>
                  <LegacyRiskBadge score={area.environmentalScore} />
                </div>
              ))}
            </article>

            <article className="panel">
              <h2>Top 3 Most Risky Areas</h2>
              {highestRiskAreas.map((area: DhakaArea) => (
                <div key={area.id} className="legacy-list-row">
                  <span>{area.name}</span>
                  <LegacyRiskBadge score={area.environmentalScore} />
                </div>
              ))}
            </article>
          </section>

          <section className="panel">
            <h2>Average AQI by Area</h2>
            <LegacyAqiChart areas={areas} />
          </section>
        </main>
      </div>
    </div>
  );
}
