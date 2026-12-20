const MAX_ROWS = 5;

/** Most common values as bars. Anything past the top few is summed up. */
export default function Breakdown({ title, values }: { title: string; values: string[] }) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);

  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  const rows = sorted.slice(0, MAX_ROWS);
  const rest = sorted.slice(MAX_ROWS).reduce((sum, [, count]) => sum + count, 0);
  if (rest > 0) rows.push(["Everything else", rest]);

  return (
    <section className="sheet p-6">
      <h2 className="text-xl">{title}</h2>
      <ul className="mt-4 space-y-3.5">
        {rows.map(([label, count]) => {
          const percent = (count / values.length) * 100;
          return (
            <li key={label} title={`${label}: ${count} of ${values.length} (${Math.round(percent)}%)`}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate">{label}</span>
                <span className="font-semibold tabular-nums">{count}</span>
              </div>
              <div className="mt-1.5 h-2">
                <div className="h-full min-w-1 rounded-r-[4px] bg-series" style={{ width: `${percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
