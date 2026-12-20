import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MessagePage from "@/components/message-page";
import ResumeViewer from "@/components/resume-viewer";
import { isExpired } from "@/lib/format";
import { isUuid } from "@/lib/slug";
import { RESUME_BUCKET, resumeStoragePath } from "@/lib/storage-path";
import { supabaseAdmin } from "@/lib/supabase-admin";

/** How long the private file URL works. It is created again on every visit. */
const FILE_URL_TTL_SECONDS = 10 * 60;

interface ViewPageProps {
  params: Promise<{ id: string }>;
}

/** Look a resume up by id or slug. cache() lets the page and its metadata share one query. */
const getResume = cache(async (idOrSlug: string) => {
  const { data, error } = await supabaseAdmin
    .from("resumes")
    .select("id, user_id, file_url, title, expires_at")
    .eq(isUuid(idOrSlug) ? "id" : "slug", idOrSlug.toLowerCase())
    .maybeSingle();
  // A database failure is not "not found". Let the error page handle it.
  if (error) throw new Error(`Resume lookup failed: ${error.message}`);
  return data;
});

export async function generateMetadata({ params }: ViewPageProps): Promise<Metadata> {
  const resume = await getResume((await params).id);
  return {
    title: resume && !isExpired(resume.expires_at) ? { absolute: resume.title } : "Resume",
    description: "A resume shared with Sentinel Vision.",
    robots: { index: false, follow: false },
  };
}

/**
 * Public resume page, open to anyone with the link.
 *
 * It runs on the server with the service-role key, so the checks here are the
 * access control: the resume must exist and not have expired, and its file must
 * be in its owner's folder. Only then is a short-lived file URL created.
 */
export default async function ViewPage({ params }: ViewPageProps) {
  const resume = await getResume((await params).id);
  if (!resume) notFound();

  if (isExpired(resume.expires_at)) {
    return (
      <MessagePage
        title="This link no longer works"
        text="It expired, or its owner turned it off. Ask them for a new one if you still need the resume."
      />
    );
  }

  const path = resumeStoragePath(resume.file_url, resume.user_id);
  const { data: file } = path
    ? await supabaseAdmin.storage.from(RESUME_BUCKET).createSignedUrl(path, FILE_URL_TTL_SECONDS)
    : { data: null };

  if (!file) {
    console.error("No readable file for resume", resume.id);
    return (
      <MessagePage
        title="This resume can't be shown"
        text="Its file is missing. Let the person who sent you the link know, so they can upload it again."
      />
    );
  }

  return (
    <main className="px-3 pb-10 pt-6 sm:px-6">
      <div className="mx-auto max-w-[850px]">
        <h1 className="break-words text-2xl">{resume.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The owner sees that this was opened: the time, approximate location, type of device and how
          long it was on screen. Not your name or IP address.{" "}
          <Link href="/privacy" target="_blank" className="text-link">How this works</Link>
        </p>
        <ResumeViewer fileUrl={file.signedUrl} resumeId={resume.id} />
        <p className="mt-8 text-center text-sm text-muted">
          Shared with <Link href="/" className="text-link">Sentinel Vision</Link>
        </p>
      </div>
    </main>
  );
}
