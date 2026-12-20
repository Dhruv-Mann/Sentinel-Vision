import "server-only";
import { Resend } from "resend";
import { formatLocation } from "@/lib/format";
import { escapeHtml } from "@/lib/html";
import { supabaseAdmin } from "@/lib/supabase-admin";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * "onboarding@resend.dev" only delivers to the Resend account's own address.
 * To email other users, verify a domain and set RESEND_FROM_EMAIL.
 */
const SENDER = process.env.RESEND_FROM_EMAIL || "Sentinel <onboarding@resend.dev>";

/** At most one email per resume in this window, so reloads can't flood an inbox. */
const QUIET_PERIOD_MS = 5 * 60_000;

interface ViewNotification {
  eventId: string;
  resume: { id: string; user_id: string; title: string };
  city: string | null;
  country: string | null;
  browser: string;
  os: string;
}

export async function sendViewNotification(view: ViewNotification): Promise<void> {
  if (!resend) return;

  const { count, error } = await supabaseAdmin
    .from("analytics_events")
    .select("id", { count: "exact", head: true })
    .eq("resume_id", view.resume.id)
    .neq("id", view.eventId)
    .gte("timestamp", new Date(Date.now() - QUIET_PERIOD_MS).toISOString());
  if (error || count) return;

  const { data } = await supabaseAdmin.auth.admin.getUserById(view.resume.user_id);
  const email = data.user?.email;
  if (!email) return;

  const rows = [
    ["Location", formatLocation(view.city, view.country)],
    ["Browser", view.browser],
    ["System", view.os],
  ]
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 0;border-top:1px solid #d5d7e4;color:#585a80">${label}</td>
          <td style="padding:8px 0;border-top:1px solid #d5d7e4;text-align:right">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  const result = await resend.emails.send({
    from: SENDER,
    to: email,
    subject: `Your resume was opened: ${view.resume.title.replace(/\s+/g, " ")}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px 24px;color:#1f2050">
        <h1 style="margin:0 0 6px;font-size:20px">Your resume was opened</h1>
        <p style="margin:0 0 20px;font-size:15px;color:#585a80">${escapeHtml(view.resume.title)}</p>
        <table style="width:100%;border-collapse:collapse;font-size:15px">${rows}</table>
        <p style="margin:24px 0 0;font-size:13px;color:#585a80">
          Sent by Sentinel Vision. You get at most one email per resume every five minutes.
        </p>
      </div>`,
  });
  // The SDK returns errors instead of throwing them.
  if (result.error) console.error("View notification failed:", result.error.message);
}
