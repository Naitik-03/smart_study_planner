import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function WeeklyStudyChart({ days = [] }) {
  if (!days.length) {
    return null;
  }

  const chartData = days.map((d) => ({
    day: d.date.slice(5),
    Planned: d.plannedMinutes,
    Completed: d.completedMinutes,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E3D3B4" />
          <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#85664C" }} />
          <YAxis tick={{ fontSize: 12, fill: "#85664C" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FCF5E6",
              border: "2px solid #3A2618",
              borderRadius: "8px",
              color: "#3A2618",
              fontSize: "13px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "13px", color: "#3A2618" }} />
          <Bar
            dataKey="Planned"
            fill="#EBD6B0"
            stroke="#3A2618"
            strokeWidth={1.5}
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="Completed"
            fill="#7A4B2A"
            stroke="#3A2618"
            strokeWidth={1.5}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
