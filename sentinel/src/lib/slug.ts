const MAX_SLUG_LENGTH = 60;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/** "Jane Doe – CV (2026)" -> "jane-doe-cv-2026". May return "". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // é -> e
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, "");
}

/**
 * Slug for a new upload. The random suffix keeps it unique and, because the
 * link is the only thing protecting a resume, hard to guess from a name.
 */
export function generateSlug(title: string): string {
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  return `${slugify(title) || "resume"}-${suffix}`;
}
