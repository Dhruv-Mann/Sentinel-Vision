/** A row of headline numbers. */
export default function Figures({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="sheet grid grid-cols-2 gap-x-6 gap-y-6 p-6 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="mt-1 truncate text-3xl font-semibold tracking-tight [font-stretch:82%] [word-spacing:0.06em]" title={item.value}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
