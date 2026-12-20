export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** Vercel sends "IN"; older rows hold "India". Show (and count) both as "India". */
export function countryName(country: string | null): string | null {
  if (!country || !/^[A-Z]{2}$/.test(country)) return country;
  try {
    return regionNames.of(country) ?? country;
  } catch {
    return country;
  }
}

export function formatLocation(city: string | null, country: string | null): string {
  return [city, countryName(country)].filter(Boolean).join(", ") || "Unknown";
}

/** Add calendar months, so Jan 31 + 1 month is Feb 28 rather than Mar 3. */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

export function isExpired(expiresAt: string | null): boolean {
  return expiresAt !== null && new Date(expiresAt) <= new Date();
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * Views per calendar day for the last `days` days, in the reader's time zone.
 * Days without views are included as 0, otherwise the chart hides the gaps.
 */
export function viewsPerDay(
  timestamps: string[],
  days: number,
  today = new Date(),
): { label: string; views: number }[] {
  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    const key = dayKey(new Date(ts));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from({ length: days }, (_, i) => {
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (days - 1 - i),
    );
    return {
      label: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      views: counts.get(dayKey(day)) ?? 0,
    };
  });
}
