"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLoading from "@/app/dashboard/loading";
import ResumeRow, { type ResumeSummary } from "@/components/dashboard/resume-row";
import UploadButton from "@/components/dashboard/upload-button";
import Figures from "@/components/figures";
import { fetchAll } from "@/lib/fetch-all";
import { formatDuration } from "@/lib/format";
import { supabase } from "@/lib/supabase";

/** Row-level security limits both queries to the signed-in user's own data. */
async function loadResumes(): Promise<ResumeSummary[]> {
  const [resumes, events] = await Promise.all([
    supabase
      .from("resumes")
      .select("id, title, slug, expires_at")
      .order("created_at", { ascending: false }),
    fetchAll((from, to) =>
      supabase
        .from("analytics_events")
        .select("resume_id, duration_seconds, timestamp", { count: "exact" })
        .eq("event_type", "view")
        .order("timestamp")
        .order("id")
        .range(from, to),
    ),
  ]);
  if (resumes.error) throw new Error(resumes.error.message);

  const stats = new Map<string, { views: number; seconds: number; lastViewed: string }>();
  for (const event of events) {
    const entry = stats.get(event.resume_id) ?? { views: 0, seconds: 0, lastViewed: "" };
    entry.views += 1;
    entry.seconds += event.duration_seconds ?? 0;
    entry.lastViewed = event.timestamp; // oldest first, so the last one wins
    stats.set(event.resume_id, entry);
  }

  return resumes.data.map((resume) => {
    const entry = stats.get(resume.id);
    return {
      id: resume.id,
      title: resume.title,
      slug: resume.slug,
      expiresAt: resume.expires_at,
      views: entry?.views ?? 0,
      totalSeconds: entry?.seconds ?? 0,
      lastViewed: entry?.lastViewed ?? null,
    };
  });
}

export default function DashboardPage() {
  const [resumes, setResumes] = useState<ResumeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  // The current list stays on screen while it refreshes, so rows keep their state.
  const refresh = useCallback(
    () =>
      loadResumes().then(
        (rows) => {
          setResumes(rows);
          setFailed(false);
        },
        (error) => {
          console.error("Load resumes error:", error);
          setFailed(true);
        },
      ),
    [],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!resumes && !failed) return <DashboardLoading />;

  const views = resumes?.reduce((sum, r) => sum + r.views, 0) ?? 0;
  const seconds = resumes?.reduce((sum, r) => sum + r.totalSeconds, 0) ?? 0;
  const top = resumes?.reduce<ResumeSummary | null>(
    (best, r) => (r.views > (best?.views ?? 0) ? r : best),
    null,
  );

  return (
    <main className="frame py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-4xl">Your resumes</h1>
        {resumes && resumes.length > 0 && <UploadButton onUploaded={refresh} />}
      </div>

      {failed && (
        <div role="alert" className="sheet mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
          <p>
            {resumes
              ? "The list couldn't be refreshed, so it may be out of date."
              : "Your resumes couldn't be loaded. They are safe, but we can't reach them right now."}
          </p>
          <button type="button" onClick={() => void refresh()} className="btn btn-quiet">Try again</button>
        </div>
      )}

      {resumes?.length === 0 && (
        <div className="sheet mt-8 max-w-xl p-8">
          <h2 className="text-2xl">Upload your first resume</h2>
          <p className="mb-6 mt-2 leading-relaxed text-muted">
            Choose a PDF of up to 10 MB. You get a link to send, and this page shows each time it is
            opened.
          </p>
          <UploadButton onUploaded={refresh} />
        </div>
      )}

      {resumes && resumes.length > 0 && (
        <>
          <div className="mt-8">
            <Figures
              items={[
                { label: "Times opened", value: views.toLocaleString("en-US") },
                { label: "Average time", value: views ? formatDuration(Math.round(seconds / views)) : "None yet" },
                { label: "Resumes", value: String(resumes.length) },
                { label: "Opened most", value: top?.title ?? "None yet" },
              ]}
            />
          </div>

          <ul className="sheet mt-6 divide-y divide-rule">
            {resumes.map((resume) => (
              <ResumeRow key={resume.id} resume={resume} onChange={refresh} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
