"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import DashboardLoading from "@/app/dashboard/loading";
import Breakdown from "@/components/dashboard/breakdown";
import ViewsChart from "@/components/dashboard/views-chart";
import Figures from "@/components/figures";
import { toCsv } from "@/lib/csv";
import { fetchAll } from "@/lib/fetch-all";
import { formatDate, formatDateTime, formatDuration, formatLocation } from "@/lib/format";
import { isUuid, slugify } from "@/lib/slug";
import { supabase } from "@/lib/supabase";

interface View {
  id: string;
  timestamp: string;
  location: string;
  device: string;
  browser: string;
  os: string;
  seconds: number;
}

interface Analytics {
  title: string;
  createdAt: string;
  /** Newest first */
  views: View[];
}

const ROWS_PER_PAGE = 50;

/** Returns null if there is no such resume, or it belongs to someone else. */
async function loadAnalytics(id: string): Promise<Analytics | null> {
  if (!isUuid(id)) return null;

  const { data: resume, error } = await supabase
    .from("resumes")
    .select("title, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!resume) return null;

  const events = await fetchAll((from, to) =>
    supabase
      .from("analytics_events")
      .select("id, city, country, device_type, browser, os, duration_seconds, timestamp", { count: "exact" })
      .eq("resume_id", id)
      .eq("event_type", "view")
      .order("timestamp")
      .order("id")
      .range(from, to),
  );

  return {
    title: resume.title,
    createdAt: resume.created_at,
    views: events.reverse().map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      location: formatLocation(event.city, event.country),
      device: capitalize(event.device_type ?? "unknown"),
      browser: event.browser ?? "Unknown",
      os: event.os ?? "Unknown",
      seconds: event.duration_seconds ?? 0,
    })),
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function downloadCsv({ title, views }: Analytics) {
  const csv = toCsv([
    ["Opened at (UTC)", "Location", "Device", "Browser", "System", "Seconds on screen"],
    ...views.map((v) => [new Date(v.timestamp).toISOString(), v.location, v.device, v.browser, v.os, v.seconds]),
  ]);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(title) || "resume"}-views.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

type State = { status: "loading" | "missing" | "failed" } | { status: "ready"; analytics: Analytics };

export default function ResumeAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<State>({ status: "loading" });
  const [rowLimit, setRowLimit] = useState(ROWS_PER_PAGE);

  const load = useCallback(
    () =>
      loadAnalytics(id).then(
        (analytics) => setState(analytics ? { status: "ready", analytics } : { status: "missing" }),
        (error) => {
          console.error("Load analytics error:", error);
          setState({ status: "failed" });
        },
      ),
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === "loading") return <DashboardLoading />;

  const back = (
    <Link href="/dashboard" className="text-link inline-flex items-center gap-1.5 text-sm font-semibold">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Your resumes
    </Link>
  );

  if (state.status !== "ready") {
    return (
      <main className="frame py-6">
        {back}
        <div role="alert" className="sheet mt-6 max-w-xl p-8">
          <h1 className="text-2xl">
            {state.status === "missing" ? "This resume doesn't exist" : "This record couldn't be loaded"}
          </h1>
          <p className="mt-2 leading-relaxed text-muted">
            {state.status === "missing"
              ? "It may have been deleted, or it belongs to another account."
              : "Check your connection and try again."}
          </p>
          {state.status === "failed" && (
            <button type="button" onClick={() => void load()} className="btn btn-primary mt-6">Try again</button>
          )}
        </div>
      </main>
    );
  }

  const { analytics } = state;
  const { title, createdAt, views } = analytics;
  const totalSeconds = views.reduce((sum, v) => sum + v.seconds, 0);
  const places = new Set(views.map((v) => v.location).filter((location) => location !== "Unknown")).size;

  return (
    <main className="frame py-6">
      {back}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-4xl">{title}</h1>
          <p className="mt-2 text-muted">Uploaded {formatDate(createdAt)}</p>
        </div>
        {views.length > 0 && (
          <button type="button" onClick={() => downloadCsv(analytics)} className="btn btn-quiet">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download CSV
          </button>
        )}
      </div>

      {views.length === 0 ? (
        <div className="sheet mt-8 max-w-xl p-8">
          <h2 className="text-2xl">Not opened yet</h2>
          <p className="mt-2 leading-relaxed text-muted">
            Copy the link from your resumes page and send it. The first time someone opens it, the
            record starts here.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8">
            <Figures
              items={[
                { label: "Times opened", value: views.length.toLocaleString("en-US") },
                { label: "Average time", value: formatDuration(Math.round(totalSeconds / views.length)) },
                { label: "Last opened", value: formatDate(views[0].timestamp) },
                { label: "Different places", value: String(places) },
              ]}
            />
          </div>

          <section className="sheet mt-6 p-6">
            <h2 className="text-xl">Opens per day, last 30 days</h2>
            <ViewsChart timestamps={views.map((v) => v.timestamp)} />
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Breakdown title="Places" values={views.map((v) => v.location)} />
            <Breakdown title="Browsers" values={views.map((v) => v.browser)} />
            <Breakdown title="Devices" values={views.map((v) => v.device)} />
          </div>

          <section className="sheet mt-6">
            <h2 className="px-6 pb-3 pt-6 text-xl">Every time it was opened</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th scope="col" className="px-6 py-2 font-medium">When</th>
                    <th scope="col" className="px-3 py-2 font-medium">Place</th>
                    <th scope="col" className="px-3 py-2 font-medium">Device</th>
                    <th scope="col" className="px-3 py-2 font-medium">Browser</th>
                    <th scope="col" className="px-6 py-2 text-right font-medium">On screen</th>
                  </tr>
                </thead>
                <tbody>
                  {views.slice(0, rowLimit).map((view) => (
                    <tr key={view.id} className="border-t border-rule">
                      <td className="whitespace-nowrap px-6 py-3 tabular-nums">{formatDateTime(view.timestamp)}</td>
                      <td className="px-3 py-3">{view.location}</td>
                      <td className="px-3 py-3">{view.device}</td>
                      <td className="px-3 py-3">{view.browser} on {view.os}</td>
                      <td className="whitespace-nowrap px-6 py-3 text-right font-semibold tabular-nums">
                        {formatDuration(view.seconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {views.length > rowLimit && (
              <div className="border-t border-rule p-4 text-center">
                <button
                  type="button"
                  onClick={() => setRowLimit((limit) => limit + ROWS_PER_PAGE)}
                  className="btn btn-quiet btn-small"
                >
                  Show {Math.min(ROWS_PER_PAGE, views.length - rowLimit)} more
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
