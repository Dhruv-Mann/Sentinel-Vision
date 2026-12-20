"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, LinkIcon, Pencil, Power, Trash2 } from "lucide-react";
import { deleteResume } from "@/app/dashboard/actions";
import ConfirmDialog from "@/components/dashboard/confirm-dialog";
import InlineEdit from "@/components/dashboard/inline-edit";
import { addMonths, formatDate, isExpired } from "@/lib/format";
import { isUuid, slugify } from "@/lib/slug";
import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

export interface ResumeSummary {
  id: string;
  title: string;
  slug: string | null;
  expiresAt: string | null;
  views: number;
  totalSeconds: number;
  lastViewed: string | null;
}

type ResumeUpdate = Database["public"]["Tables"]["resumes"]["Update"];

const EXPIRY_MONTHS = [1, 2, 3, 4, 5, 6, 7];
const UNIQUE_VIOLATION = "23505";

interface ResumeRowProps {
  resume: ResumeSummary;
  /** Reload the list after something was saved. */
  onChange: () => Promise<void>;
}

export default function ResumeRow({ resume, onChange }: ResumeRowProps) {
  const { id, title, slug, expiresAt } = resume;
  const [editing, setEditing] = useState<"title" | "slug" | null>(null);
  const [confirming, setConfirming] = useState<"turn-off" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expired = isExpired(expiresAt);
  const path = `/view/${slug ?? id}`;

  /** Save changes to this resume. Returns an error to show, or null. */
  async function save(changes: ResumeUpdate): Promise<string | null> {
    const { data, error } = await supabase.from("resumes").update(changes).eq("id", id).select("id");
    if (error?.code === UNIQUE_VIOLATION) return "Someone already uses that address. Try another.";
    // Row-level security reports "not allowed" as zero rows, not as an error.
    if (error || data.length === 0) return "That couldn't be saved. Please try again.";
    await onChange();
    return null;
  }

  async function saveTitle(value: string) {
    const next = value.trim();
    if (!next) return "Give the resume a name.";
    const problem = next === title ? null : await save({ title: next });
    if (!problem) setEditing(null);
    return problem;
  }

  async function saveSlug(value: string) {
    const next = slugify(value) || null;
    // Looks like a resume id, so it would never be found by slug.
    if (next && isUuid(next)) return "That address can't be used. Try another.";
    if (!next && value.trim()) return "Use letters a to z, numbers and dashes.";
    const problem = next === slug ? null : await save({ slug: next });
    if (!problem) setEditing(null);
    return problem;
  }

  async function changeExpiry(value: string) {
    setError(null);
    const expires_at = value === "never" ? null : addMonths(new Date(), Number(value)).toISOString();
    setError(await save({ expires_at }));
  }

  async function copyLink() {
    setError(null);
    const url = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(`Your browser blocked copying. The link is ${url}`);
    }
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      if (confirming === "turn-off") {
        const problem = await save({ expires_at: new Date().toISOString() });
        setError(problem);
        if (!problem) setConfirming(null);
      } else {
        const { ok } = await deleteResume(id);
        if (ok) await onChange();
        else setError("It couldn't be deleted. Please try again.");
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    }
    setBusy(false);
  }

  return (
    <li className="grid gap-x-8 gap-y-4 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div className="min-w-0">
        {editing === "title" ? (
          <InlineEdit
            label="Resume name"
            initialValue={title}
            maxLength={200}
            onSave={saveTitle}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <div className="flex items-center gap-1">
            <h2 className="min-w-0 truncate text-xl">
              <Link href={`/dashboard/resume/${id}`} className="text-link" title={title}>{title}</Link>
            </h2>
            <button
              type="button"
              onClick={() => setEditing("title")}
              aria-label={`Rename ${title}`}
              title="Rename"
              className="btn btn-small btn-icon shrink-0 text-muted hover:bg-hover"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>
        )}

        {editing === "slug" ? (
          <div className="mt-2">
            <InlineEdit
              label="Link address"
              prefix="/view/"
              initialValue={slug ?? ""}
              maxLength={60}
              onSave={saveSlug}
              onCancel={() => setEditing(null)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing("slug")}
            title="Change the link address"
            className="mt-0.5 flex max-w-full items-center gap-2 py-1 text-sm text-muted hover:text-ink"
          >
            <LinkIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">Change link address: </span>
            <span className="truncate">{path}</span>
          </button>
        )}

        <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <span className={resume.views > 0 ? "rounded-sm bg-canary px-1.5 py-0.5 font-semibold text-carbon" : "text-muted"}>
            {openedLabel(resume.views)}
          </span>
          {resume.lastViewed && <span className="text-muted">Last on {formatDate(resume.lastViewed)}</span>}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`When the link for ${title} stops working`}
          value=""
          onChange={(event) => void changeExpiry(event.target.value)}
          className={`field field-small w-auto ${expired ? "border-stamp font-semibold text-stamp" : ""}`}
        >
          <option value="" hidden>
            {expired ? "Link is off" : expiresAt ? `Until ${formatDate(expiresAt)}` : "Never expires"}
          </option>
          {EXPIRY_MONTHS.map((months) => (
            <option key={months} value={months}>
              On for {months} {months === 1 ? "month" : "months"}
            </option>
          ))}
          <option value="never">Never expires</option>
        </select>

        <button type="button" onClick={copyLink} className="btn btn-quiet btn-small min-w-[7.5rem]">
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
        </button>

        {!expired && (
          <button
            type="button"
            onClick={() => setConfirming("turn-off")}
            aria-label={`Turn off the link for ${title}`}
            title="Turn off link"
            className="btn btn-quiet btn-small btn-icon"
          >
            <Power className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setConfirming("delete")}
          aria-label={`Delete ${title}`}
          title="Delete"
          className="btn btn-quiet btn-small btn-icon hover:text-stamp"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {error && !confirming && <p role="alert" className="text-sm text-stamp lg:col-span-2">{error}</p>}

      {confirming && (
        <ConfirmDialog
          title={confirming === "delete" ? `Delete ${title}?` : "Turn off this link?"}
          text={
            confirming === "delete"
              ? "This deletes the PDF, its link and the record of every time it was opened. It can't be undone."
              : "Anyone who opens it will see that the link no longer works. You can turn it back on by choosing a new expiry date."
          }
          confirmLabel={confirming === "delete" ? "Delete resume" : "Turn off link"}
          busy={busy}
          error={error}
          onConfirm={() => void confirm()}
          onCancel={() => {
            setConfirming(null);
            setError(null);
          }}
        />
      )}
    </li>
  );
}

function openedLabel(views: number): string {
  if (views === 0) return "Not opened yet";
  if (views === 1) return "Opened once";
  return `Opened ${views.toLocaleString("en-US")} times`;
}
