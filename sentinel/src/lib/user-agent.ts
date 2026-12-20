export type DeviceType = "mobile" | "tablet" | "desktop";

export interface ParsedUserAgent {
  browser: string;
  os: string;
  device: DeviceType;
}

/**
 * Coarse browser / OS / device detection.
 *
 * Order matters, because user agents impersonate each other:
 *  - iPhones contain "like Mac OS X", so iOS is tested before macOS.
 *  - Android contains "Linux", so Android is tested before Linux.
 *  - Edge, Opera and Samsung Internet all contain "Chrome/".
 *  - Every iOS browser contains "Safari/" (CriOS = Chrome, FxiOS = Firefox).
 *
 * @param touch Whether the screen is multi-touch. iPadOS sends a Mac user
 *   agent, and touch support is the only thing that gives it away.
 */
export function parseUserAgent(ua: string, touch = false): ParsedUserAgent {
  const isIPad = /ipad/i.test(ua) || (/macintosh/i.test(ua) && touch);
  return {
    browser: parseBrowser(ua),
    os: parseOS(ua, isIPad),
    device: parseDevice(ua, isIPad),
  };
}

function parseBrowser(ua: string): string {
  if (/\bedg(e|a|ios)?\//i.test(ua)) return "Edge";
  if (/\b(opr|opt|opios)\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser\//i.test(ua)) return "Samsung Internet";
  if (/\b(firefox|fxios)\//i.test(ua)) return "Firefox";
  if (/\b(chrome|chromium|crios)\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua)) return "Safari";
  return "Other";
}

function parseOS(ua: string, isIPad: boolean): string {
  if (isIPad || /iphone|ipod/i.test(ua)) return "iOS";
  if (/windows/i.test(ua)) return "Windows";
  if (/macintosh|mac os/i.test(ua)) return "macOS";
  if (/android/i.test(ua)) return "Android";
  if (/\bcros\b/i.test(ua)) return "ChromeOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

function parseDevice(ua: string, isIPad: boolean): DeviceType {
  if (isIPad || /tablet|playbook|silk/i.test(ua)) return "tablet";
  // Android phones say "Mobile"; Android tablets leave it out.
  if (/android/i.test(ua)) return /mobile/i.test(ua) ? "mobile" : "tablet";
  if (/mobile|iphone|ipod/i.test(ua)) return "mobile";
  return "desktop";
}

/** Link-preview fetchers and crawlers are not people reading a resume. */
export function isBot(ua: string): boolean {
  return /bot\b|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse/i.test(ua);
}
