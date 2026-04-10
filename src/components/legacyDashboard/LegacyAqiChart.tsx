import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type AreaItem = {
  name: string;
  aqi: number;
};

export function LegacyAqiChart({ areas }: { areas: AreaItem[] }) {
  const data = areas.map((area) => ({
    name: area.name,
    AQI: area.aqi,
  }));

  return (
    <div className="legacy-chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d6efe4" />
          <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} height={46} />
          <YAxis />
          <Tooltip cursor={{ fill: "rgba(17, 24, 39, 0.06)" }} />
          <Bar dataKey="AQI" fill="#0f766e" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
