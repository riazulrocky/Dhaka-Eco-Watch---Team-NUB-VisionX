import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useAuth } from "@/context/AuthContext";
import dhakaAreas from "@/data/dhakaAreas.json";

type ViewFilter = "all" | "moderate-high" | "high";

type DhakaMeta = {
  name: string;
  latitude: number;
  longitude: number;
  waterRisk: string;
  wasteLevel: string;
  note: string;
};

function markerColorByRisk(risk: "low" | "moderate" | "high"): string {
  if (risk === "high") return "#dc2626";
  if (risk === "moderate") return "#f59e0b";
  return "#16a34a";
}

export function DashboardPage() {
  const { currentUser, areas, alerts } = useAuth();
  const [viewFilter, setViewFilter] = useState<ViewFilter>("all");
  const [showSafest, setShowSafest] = useState(false);
  const [showHighest, setShowHighest] = useState(false);

  const metaByName = useMemo(() => {
    return (dhakaAreas as DhakaMeta[]).reduce<Record<string, DhakaMeta>>((acc, item) => {
      acc[item.name] = item;
      return acc;
    }, {});
  }, []);

  const mergedAreas = useMemo(
    () =>
      areas.map((area) => {
        const meta = metaByName[area.name];
        return {
          ...area,
          latitude: meta?.latitude ?? 23.8103,
          longitude: meta?.longitude ?? 90.4125,
          waterRisk: meta?.waterRisk ?? "unknown",
          wasteLevel: meta?.wasteLevel ?? "unknown",
          note: meta?.note ?? "No note available.",
        };
      }),
    [areas, metaByName],
  );

  const filteredByView = useMemo(() => {
    if (viewFilter === "all") return mergedAreas;
    if (viewFilter === "high") return mergedAreas.filter((area) => area.riskLevel === "high");
    return mergedAreas.filter((area) => area.riskLevel === "moderate" || area.riskLevel === "high");
  }, [mergedAreas, viewFilter]);

  const safestAreas = useMemo(
    () => [...mergedAreas].sort((a, b) => a.latestAqi - b.latestAqi).slice(0, 3),
    [mergedAreas],
  );

  const highestRiskAreas = useMemo(
    () =>
      [...mergedAreas]
        .sort((a, b) => {
          const score = { high: 3, moderate: 2, low: 1 };
          if (score[a.riskLevel] !== score[b.riskLevel]) {
            return score[b.riskLevel] - score[a.riskLevel];
          }
          return b.latestAqi - a.latestAqi;
        })
        .slice(0, 3),
    [mergedAreas],
  );

  const displayedAreas = useMemo(() => {
    if (!showSafest && !showHighest) return filteredByView;
    const ids = new Set<string>();
    if (showSafest) safestAreas.forEach((area) => ids.add(area.id));
    if (showHighest) highestRiskAreas.forEach((area) => ids.add(area.id));
    return filteredByView.filter((area) => ids.has(area.id));
  }, [filteredByView, highestRiskAreas, safestAreas, showHighest, showSafest]);

  const avgAqi = useMemo(
    () => Math.round(mergedAreas.reduce((sum, area) => sum + area.latestAqi, 0) / Math.max(mergedAreas.length, 1)),
    [mergedAreas],
  );

  const highRiskCount = useMemo(() => mergedAreas.filter((area) => area.riskLevel === "high").length, [mergedAreas]);

  const visibleAlerts = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "admin") return alerts.slice(0, 8);
    return alerts.filter((item) => item.userId === currentUser.id).slice(0, 8);
  }, [alerts, currentUser]);

  const chartData = useMemo(
    () => mergedAreas.map((area) => ({ name: area.name, AQI: area.latestAqi })),
    [mergedAreas],
  );

  const lastUpdated = useMemo(() => {
    const timestamps = mergedAreas.map((area) => area.updatedAt).filter(Boolean);
    if (timestamps.length === 0) return "N/A";
    return new Date(timestamps.sort().at(-1) ?? "").toLocaleString();
  }, [mergedAreas]);

  if (!currentUser) {
    return null;
  }

  return (
    <section className="merged-dashboard">
      <header className="panel merged-header">
        <p>Unified Live Dashboard</p>
        <h1>Dhaka EcoWatch Dashboard</h1>
        <span>
          Real data auto-sync is enabled. Last update: {lastUpdated}. Role: {currentUser.role.toUpperCase()}
        </span>
      </header>

      <div className="merged-grid">
        <aside className="merged-sidebar">
          <section className="panel">
            <h2>View Controls</h2>
            <div className="legacy-buttons-grid">
              <button
                type="button"
                className={viewFilter === "all" ? "legacy-btn legacy-btn-active" : "legacy-btn"}
                onClick={() => setViewFilter("all")}
              >
                Show All
              </button>
              <button
                type="button"
                className={viewFilter === "moderate-high" ? "legacy-btn legacy-btn-active" : "legacy-btn"}
                onClick={() => setViewFilter("moderate-high")}
              >
                Moderate + High
              </button>
              <button
                type="button"
                className={viewFilter === "high" ? "legacy-btn legacy-btn-active" : "legacy-btn"}
                onClick={() => setViewFilter("high")}
              >
                High Only
              </button>
            </div>
            <label className="legacy-inline-label">
              <input type="checkbox" checked={showSafest} onChange={(e) => setShowSafest(e.target.checked)} />
              Show Top 3 Safest
            </label>
            <label className="legacy-inline-label">
              <input type="checkbox" checked={showHighest} onChange={(e) => setShowHighest(e.target.checked)} />
              Show Top 3 Highest Risk
            </label>
          </section>

          <section className="panel merged-summary">
            <h2>Live Summary</h2>
            <article>
              <p>Average AQI</p>
              <strong>{avgAqi}</strong>
            </article>
            <article>
              <p>High-Risk Areas</p>
              <strong>{highRiskCount}</strong>
            </article>
            <article>
              <p>Email Alerts Logged</p>
              <strong>{alerts.length}</strong>
            </article>
          </section>

          <section className="panel">
            <h2>Safety Recommendations</h2>
            <ul>
              <li>Low: Continue normal activity with routine precautions.</li>
              <li>Moderate: Limit prolonged outdoor exposure and wear masks.</li>
              <li>High: Minimize outdoor movement and follow emergency advisories.</li>
              <li>Avoid waterlogging routes during heavy rain in vulnerable zones.</li>
            </ul>
          </section>

          <section className="panel">
            <h2>Email Alert Feed</h2>
            {visibleAlerts.length === 0 ? <p>No recent email alerts.</p> : null}
            <ul>
              {visibleAlerts.map((item) => (
                <li key={item.id}>
                  <strong>[{item.dispatchMode}]</strong> {item.recipientEmail} - {item.message}
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <main className="merged-main">
          <div className="legacy-map-wrap">
            <MapContainer
              center={[23.8103, 90.4125]}
              zoom={12}
              minZoom={11}
              maxZoom={15}
              scrollWheelZoom
              className="legacy-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {displayedAreas.map((area) => (
                <CircleMarker
                  key={area.id}
                  center={[area.latitude, area.longitude]}
                  radius={10}
                  pathOptions={{
                    color: markerColorByRisk(area.riskLevel),
                    fillColor: markerColorByRisk(area.riskLevel),
                    fillOpacity: 0.75,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="legacy-popup">
                      <div className="legacy-popup-head">
                        <h3>{area.name}</h3>
                        <span className={`legacy-risk-badge ${area.riskLevel === "high" ? "bg-rose-100 text-rose-800 border-rose-300" : area.riskLevel === "moderate" ? "bg-amber-100 text-amber-800 border-amber-300" : "bg-emerald-100 text-emerald-800 border-emerald-300"}`}>
                          {area.riskLevel}
                        </span>
                      </div>
                      <p>
                        <strong>AQI:</strong> {area.latestAqi}
                      </p>
                      <p>
                        <strong>Water risk:</strong> {area.waterRisk}
                      </p>
                      <p>
                        <strong>Waste level:</strong> {area.wasteLevel}
                      </p>
                      <p>{area.note}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <section className="legacy-toplists">
            <article className="panel">
              <h2>Top 3 Safest Areas</h2>
              {safestAreas.map((area) => (
                <div key={area.id} className="legacy-list-row">
                  <span>{area.name}</span>
                  <strong>AQI {area.latestAqi}</strong>
                </div>
              ))}
            </article>

            <article className="panel">
              <h2>Top 3 Highest Risk Areas</h2>
              {highestRiskAreas.map((area) => (
                <div key={area.id} className="legacy-list-row">
                  <span>{area.name}</span>
                  <strong>{area.riskLevel}</strong>
                </div>
              ))}
            </article>
          </section>

          <section className="panel">
            <h2>AQI Trend by Area (Live)</h2>
            <div className="legacy-chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d6efe4" />
                  <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} height={46} />
                  <YAxis />
                  <Tooltip cursor={{ fill: "rgba(17, 24, 39, 0.06)" }} />
                  <Bar dataKey="AQI" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {currentUser.role === "government" ? (
            <p>
              View assigned actions in <Link to="/government">Government Dashboard</Link>.
            </p>
          ) : null}
          {currentUser.role === "admin" ? (
            <p>
              Open <Link to="/admin">Admin Dashboard</Link> for approvals, area controls, and mail logs.
            </p>
          ) : null}
        </main>
      </div>
    </section>
  );
}
