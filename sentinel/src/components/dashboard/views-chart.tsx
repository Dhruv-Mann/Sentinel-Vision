"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { viewsPerDay } from "@/lib/format";

const DAYS = 30;
const TICK = { fill: "var(--muted)", fontSize: 12 };

export default function ViewsChart({ timestamps }: { timestamps: string[] }) {
  const data = viewsPerDay(timestamps, DAYS);

  if (data.every((day) => day.views === 0)) {
    return <p className="mt-3 text-muted">Not opened in the last 30 days. Older opens are listed below.</p>;
  }

  return (
    <div className="mt-5 overflow-x-clip">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--rule)" />
          <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={28} />
          <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} width={32} />
          <Tooltip
            cursor={{ fill: "var(--hover)" }}
            contentStyle={{
              background: "var(--sheet)",
              border: "1px solid var(--rule)",
              borderRadius: 6,
              color: "var(--ink)",
              fontSize: 14,
            }}
            itemStyle={{ color: "var(--ink)" }}
            formatter={(value) => [String(value), "Opened"]}
          />
          <Bar dataKey="views" fill="var(--series)" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
