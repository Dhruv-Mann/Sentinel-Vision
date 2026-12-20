import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../src/lib/safe-redirect.ts";
import { isBot, parseUserAgent } from "../src/lib/user-agent.ts";
import { generateSlug, isUuid, slugify } from "../src/lib/slug.ts";
import { resumeStoragePath } from "../src/lib/storage-path.ts";
import { toCsv } from "../src/lib/csv.ts";
import { addMonths, countryName, formatLocation, viewsPerDay } from "../src/lib/format.ts";
import { escapeHtml } from "../src/lib/html.ts";
import { RateLimiter } from "../src/lib/rate-limit.ts";

test("safeNextPath keeps internal paths", () => {
  assert.equal(safeNextPath("/dashboard/resume/1?tab=a#x"), "/dashboard/resume/1?tab=a#x");
});

test("safeNextPath rejects anything that could leave the site", () => {
  for (const bad of [
    null, "", "dashboard", "https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com",
    "/.//evil.com", "/x/..//evil.com", "@evil.com", ".evil.com", "javascript:alert(1)", "/login?next=/login",
  ]) {
    assert.equal(safeNextPath(bad), "/dashboard", String(bad));
  }
});

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X910) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  androidPhone: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
};

test("parseUserAgent", () => {
  assert.deepEqual(parseUserAgent(UA.iphone, true), { browser: "Safari", os: "iOS", device: "mobile" });
  assert.equal(parseUserAgent(UA.iphoneChrome, true).browser, "Chrome");
  assert.deepEqual(parseUserAgent(UA.mac), { browser: "Safari", os: "macOS", device: "desktop" });
  assert.deepEqual(parseUserAgent(UA.mac, true), { browser: "Safari", os: "iOS", device: "tablet" });
  assert.deepEqual(parseUserAgent(UA.androidTablet), { browser: "Chrome", os: "Android", device: "tablet" });
  assert.equal(parseUserAgent(UA.androidPhone).device, "mobile");
  // A touch-screen Windows laptop is still a desktop.
  assert.deepEqual(parseUserAgent(UA.edge, true), { browser: "Edge", os: "Windows", device: "desktop" });
});

test("isBot", () => {
  assert.ok(isBot("LinkedInBot/1.0 (compatible; Mozilla/5.0)"));
  assert.ok(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"));
  for (const ua of Object.values(UA)) assert.equal(isBot(ua), false);
});

test("slugs", () => {
  assert.equal(slugify("  José Núñez – CV (2026) "), "jose-nunez-cv-2026");
  assert.equal(slugify("履歴書"), "");
  assert.match(generateSlug("履歴書"), /^resume-[0-9a-f]{10}$/);
  assert.equal(slugify("a".repeat(59) + " b"), "a".repeat(59));
  assert.ok(isUuid(crypto.randomUUID()));
  assert.equal(isUuid("nope"), false);
});

test("resumeStoragePath only returns files in the owner's folder", () => {
  const me = "11111111-1111-4111-8111-111111111111";
  const other = "22222222-2222-4222-8222-222222222222";
  const base = "https://x.supabase.co/storage/v1/object/public/resumes";
  assert.equal(resumeStoragePath(`${base}/${me}/abc.pdf`, me), `${me}/abc.pdf`);
  for (const bad of [
    `${base}/${other}/abc.pdf`,
    `${base}/${me}/../${other}/abc.pdf`,
    `${base}/${me}/..%2F${other}%2Fabc.pdf`,
    `${base}/${me}/nested/abc.pdf`,
    `${base}/${me}/abc.html`,
    `https://evil.com/cv.pdf`,
    `not a url`,
    `${base}/${me}/%`,
  ]) {
    assert.equal(resumeStoragePath(bad, me), null, bad);
  }
});

test("toCsv quotes cells and defuses formulas", () => {
  assert.equal(
    toCsv([["São Paulo, BR", '=HYPERLINK("http://x")', 'say "hi"', 12]]),
    '\uFEFF"São Paulo, BR","\'=HYPERLINK(""http://x"")","say ""hi""",12',
  );
});

test("locations merge country codes with older full names", () => {
  assert.equal(countryName("IN"), "India");
  assert.equal(formatLocation("Pune", "India"), formatLocation("Pune", "IN"));
  assert.equal(formatLocation(null, "US"), "United States");
  assert.equal(formatLocation(null, null), "Unknown");
});

test("addMonths clamps to the end of short months", () => {
  assert.equal(addMonths(new Date(2027, 0, 31), 1).toDateString(), new Date(2027, 1, 28).toDateString());
  assert.equal(addMonths(new Date(2026, 11, 20), 2).toDateString(), new Date(2027, 1, 20).toDateString());
});

test("viewsPerDay fills empty days and keeps years apart", () => {
  const today = new Date(2026, 2, 5, 12);
  const days = viewsPerDay(
    [new Date(2026, 2, 5, 9), new Date(2026, 2, 3, 9), new Date(2025, 2, 5, 9)].map((d) => d.toISOString()),
    3,
    today,
  );
  assert.deepEqual(days.map((d) => d.views), [1, 0, 1]);
});

test("escapeHtml", () => {
  assert.equal(escapeHtml(`<a href="x">'&`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
});

test("RateLimiter blocks over the limit, resets, and stays bounded", () => {
  const limiter = new RateLimiter(2, 1000, 3);
  assert.equal(limiter.isLimited("a", 0), false);
  assert.equal(limiter.isLimited("a", 1), false);
  assert.equal(limiter.isLimited("a", 2), true);
  assert.equal(limiter.isLimited("b", 2), false);
  assert.equal(limiter.isLimited("a", 2000), false);
  for (let i = 0; i < 50; i++) limiter.isLimited(`k${i}`, 2000);
  assert.ok((limiter as unknown as { hits: Map<string, unknown> }).hits.size <= 3);
});
