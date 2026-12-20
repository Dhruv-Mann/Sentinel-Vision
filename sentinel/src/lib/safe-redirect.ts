const FALLBACK = "/dashboard";
const BASE = "http://internal.invalid";

/**
 * Turn an untrusted `?next=` value into a path on this site.
 *
 * A plain `startsWith("/")` check is not enough: browsers treat `//evil.com`
 * and `/\evil.com` as absolute URLs, and `/.//evil.com` normalises to the same
 * thing. So the value is parsed the way a browser would parse it, and is only
 * accepted if it stays on our origin both before and after normalisation.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return FALLBACK;

  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return FALLBACK;

    const path = url.pathname + url.search + url.hash;
    if (path.startsWith("//")) return FALLBACK;
    // Sending a signed-in user back to /login would only bounce them again.
    if (url.pathname === "/login") return FALLBACK;
    return path;
  } catch {
    return FALLBACK;
  }
}
