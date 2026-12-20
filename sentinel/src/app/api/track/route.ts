import { after, NextResponse } from "next/server";
import { isExpired } from "@/lib/format";
import { sendViewNotification } from "@/lib/notifications";
import { RateLimiter } from "@/lib/rate-limit";
import { isUuid } from "@/lib/slug";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isBot, parseUserAgent } from "@/lib/user-agent";

const MINUTE_MS = 60_000;
const MAX_BODY_LENGTH = 1_000;
/** Longest reading time counted for one view. */
const MAX_DURATION_SECONDS = 60 * 60;
/** A view stops accepting updates after this long. */
const MAX_VIEW_AGE_MS = 6 * 60 * MINUTE_MS;
/** Across all visitors and server instances, because it counts database rows. */
const MAX_VIEWS_PER_RESUME_PER_MINUTE = 30;

const newViews = new RateLimiter(6, MINUTE_MS);
const updates = new RateLimiter(60, MINUTE_MS);

/**
 * POST /api/track, called by the public resume page.
 *
 *   { resume_id, touch }                        record a view, returns { id }
 *   { resume_id, event_id, duration_seconds }   update its reading time
 *
 * Anyone can call this, so nothing in the body is trusted: browser, system,
 * device and location all come from the request headers, and times are checked
 * against the server's clock.
 */
export async function POST(request: Request) {
  // Browsers state where a request came from. Other sites may not send views.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return fail(403, "Cross-site requests are not allowed");

  // Opted out (Do Not Track / Global Privacy Control) or not a person: store nothing.
  const ua = request.headers.get("user-agent") ?? "";
  const optedOut = request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1";
  if (optedOut || isBot(ua)) return new NextResponse(null, { status: 204 });

  const body = await readBody(request);
  if (!body || !isUuid(body.resume_id)) return fail(400, "Invalid request");

  // Vercel overwrites x-forwarded-for, so a visitor can't spoof it. The address
  // is only used as a rate-limit key in memory and is never stored.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

  if (body.event_id !== undefined) {
    if (updates.isLimited(ip)) return fail(429, "Too many requests");
    return updateDuration(body.resume_id, body.event_id, body.duration_seconds);
  }

  if (newViews.isLimited(ip)) return fail(429, "Too many requests");
  return recordView(request, body.resume_id, parseUserAgent(ua, body.touch === true));
}

async function recordView(
  request: Request,
  resumeId: string,
  client: ReturnType<typeof parseUserAgent>,
) {
  const { data: resume, error: resumeError } = await supabaseAdmin
    .from("resumes")
    .select("id, user_id, title, expires_at, notify_on_view")
    .eq("id", resumeId)
    .maybeSingle();
  if (resumeError) return serverError("resume lookup", resumeError);
  if (!resume || isExpired(resume.expires_at)) return fail(404, "Resume not found");

  const { count, error: countError } = await supabaseAdmin
    .from("analytics_events")
    .select("id", { count: "exact", head: true })
    .eq("resume_id", resumeId)
    .gte("timestamp", new Date(Date.now() - MINUTE_MS).toISOString());
  if (countError) return serverError("rate check", countError);
  if ((count ?? 0) >= MAX_VIEWS_PER_RESUME_PER_MINUTE) return fail(429, "Too many requests");

  const city = geoHeader(request, "x-vercel-ip-city");
  const country = geoHeader(request, "x-vercel-ip-country");

  const { data: event, error: insertError } = await supabaseAdmin
    .from("analytics_events")
    .insert({
      resume_id: resumeId,
      event_type: "view",
      browser: client.browser,
      os: client.os,
      device_type: client.device,
      city,
      country,
      duration_seconds: 0,
    })
    .select("id")
    .single();
  if (insertError) return serverError("insert", insertError);

  if (resume.notify_on_view) {
    // after() keeps the serverless function alive until the email is sent. A
    // plain un-awaited promise can be frozen as soon as the response goes out.
    after(() =>
      sendViewNotification({
        eventId: event.id,
        resume,
        city,
        country,
        browser: client.browser,
        os: client.os,
      }).catch((error) => console.error("View notification failed:", error)),
    );
  }

  return NextResponse.json({ id: event.id });
}

async function updateDuration(resumeId: string, eventId: unknown, duration: unknown) {
  if (!isUuid(eventId) || !Number.isInteger(duration) || (duration as number) < 0) {
    return fail(400, "Invalid request");
  }
  const seconds = Math.min(duration as number, MAX_DURATION_SECONDS);
  const now = Date.now();

  // The filters are the validation. The event has to belong to this resume, be
  // recent, and be at least as old as the time claimed (5 s of slack for the
  // network). A reading time can only ever grow.
  const { error } = await supabaseAdmin
    .from("analytics_events")
    .update({ duration_seconds: seconds })
    .eq("id", eventId)
    .eq("resume_id", resumeId)
    .lt("duration_seconds", seconds)
    .gte("timestamp", new Date(now - MAX_VIEW_AGE_MS).toISOString())
    .lte("timestamp", new Date(now - (seconds - 5) * 1000).toISOString());
  if (error) return serverError("update", error);

  return new NextResponse(null, { status: 204 });
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_LENGTH) return null;
    const body: unknown = JSON.parse(text);
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Location headers are added by Vercel and URL-encoded ("S%C3%A3o%20Paulo"). */
function geoHeader(request: Request, name: string): string | null {
  const value = request.headers.get(name);
  if (!value) return null;
  try {
    return decodeURIComponent(value).slice(0, 100);
  } catch {
    return null;
  }
}

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/** Log the detail, but don't show database errors to the public. */
function serverError(step: string, error: { message: string }) {
  console.error(`Track ${step} error:`, error.message);
  return fail(500, "Something went wrong");
}
