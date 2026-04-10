import { getRiskBadgeClass, getScoreColor } from "@/utils/environment";

export default function RiskBadge({ score }) {
  const color = getScoreColor(score);

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${getRiskBadgeClass(score)}`}
    >
      {color} risk
    </span>
  );
}
