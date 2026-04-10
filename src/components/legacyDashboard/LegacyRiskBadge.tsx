import { getRiskBadgeClass, getScoreColor } from "@/utils/environment";

export function LegacyRiskBadge({ score }: { score: number }) {
  const color = getScoreColor(score);

  return (
    <span className={`legacy-risk-badge ${getRiskBadgeClass(score)}`}>
      {color} risk
    </span>
  );
}
