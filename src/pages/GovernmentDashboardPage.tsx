import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";

export function GovernmentDashboardPage() {
  const { currentUser, areas, updateAreaActionStatus } = useAuth();

  const assignedAreas = useMemo(() => {
    if (!currentUser) {
      return [];
    }
    return areas.filter(
      (area) => area.assignedOfficerId === currentUser.id || area.name === currentUser.location,
    );
  }, [areas, currentUser]);

  return (
    <section className="panel">
      <h1>Government Dashboard</h1>
      <p>Track assigned areas, update action status, and mark issues resolved.</p>

      <div className="card-grid">
        {assignedAreas.map((area) => (
          <article className="card" key={area.id}>
            <h2>{area.name}</h2>
            <p>Risk level: {area.riskLevel}</p>
            <p>AQI: {area.latestAqi}</p>
            <label>
              Action status
              <select
                value={area.actionStatus}
                onChange={(event) =>
                  updateAreaActionStatus(area.id, event.target.value as typeof area.actionStatus)
                }
              >
                <option value="none">None</option>
                <option value="in-progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </label>
          </article>
        ))}
      </div>
    </section>
  );
}
