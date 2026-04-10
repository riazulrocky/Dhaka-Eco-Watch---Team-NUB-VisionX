const RISK_LEVEL_VALUE = {
  low: 25,
  medium: 55,
  high: 85,
};

const LEVELS = ["low", "medium", "high"];

export function aqiToAirRisk(aqi) {
  if (aqi <= 50) return 20;
  if (aqi <= 100) return 40;
  if (aqi <= 150) return 60;
  if (aqi <= 200) return 78;
  if (aqi <= 300) return 92;
  return 98;
}

export function levelToRisk(level) {
  return RISK_LEVEL_VALUE[level] ?? 55;
}

export function calculateEnvironmentalScore(area) {
  const airRisk = aqiToAirRisk(area.aqi);
  const waterRisk = levelToRisk(area.waterRisk);
  const wasteRisk = levelToRisk(area.wasteLevel);

  const weightedRisk = airRisk * 0.4 + waterRisk * 0.3 + wasteRisk * 0.3;
  return Math.max(0, Math.round(100 - weightedRisk));
}

export function getScoreColor(score) {
  if (score >= 70) return "green";
  if (score >= 45) return "yellow";
  return "red";
}

export function getRiskBadgeClass(score) {
  const color = getScoreColor(score);
  if (color === "green") return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (color === "yellow") return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-rose-100 text-rose-800 border-rose-300";
}

export function getMarkerColor(area, mode, score) {
  if (mode === "air") {
    const airRisk = aqiToAirRisk(area.aqi);
    return getRiskColorFromRiskValue(airRisk);
  }

  if (mode === "water") {
    return getRiskColorFromRiskValue(levelToRisk(area.waterRisk));
  }

  if (mode === "waste") {
    return getRiskColorFromRiskValue(levelToRisk(area.wasteLevel));
  }

  return getRiskColorFromRiskValue(100 - score);
}

export function getHealthAdvice(score) {
  if (score >= 70) {
    return "Conditions are relatively safer. Continue basic precautions and stay updated.";
  }
  if (score >= 45) {
    return "Moderate risk. Limit prolonged outdoor exposure and avoid stagnant water zones.";
  }
  return "High risk. Minimize outdoor activity, use masks, and avoid flood-prone routes.";
}

export function sortBySafest(areas) {
  return [...areas].sort(
    (a, b) => b.environmentalScore - a.environmentalScore || a.aqi - b.aqi,
  );
}

export function sortByHighestRisk(areas) {
  return [...areas].sort(
    (a, b) => a.environmentalScore - b.environmentalScore || b.aqi - a.aqi,
  );
}

export function updateWaterRisk(level) {
  const index = LEVELS.indexOf(level);
  return LEVELS[Math.min(index + 1, LEVELS.length - 1)] || level;
}

export function updateWasteRisk(level) {
  const index = LEVELS.indexOf(level);
  return LEVELS[Math.max(index - 1, 0)] || level;
}

function getRiskColorFromRiskValue(value) {
  if (value <= 40) return "#16a34a";
  if (value <= 70) return "#f59e0b";
  return "#dc2626";
}
