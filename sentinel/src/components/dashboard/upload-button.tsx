"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { generateSlug } from "@/lib/slug";
import { RESUME_BUCKET } from "@/lib/storage-path";
import { supabase } from "@/lib/supabase";

const MAX_SIZE = 10 * 1024 * 1024;

/** Every PDF has "%PDF-" near the start, whatever the file is called. */
async function isPdf(file: File): Promise<boolean> {
  return (await file.slice(0, 1024).text()).includes("%PDF-");
}

/** Returns an error to show, or null if the upload worked. */
async function uploadResume(file: File): Promise<string | null> {
  if (file.size > MAX_SIZE) return "That file is over 10 MB. Export a smaller PDF and try again.";
  if (!(await isPdf(file))) return "That file isn't a PDF. Export your resume as a PDF and try again.";

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "Your session has ended. Sign in again to upload.";

  const bucket = supabase.storage.from(RESUME_BUCKET);
  const path = `${user.id}/${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await bucket.upload(path, file, { contentType: "application/pdf" });
  if (uploadError) {
    console.error("Upload error:", uploadError.message);
    return "The upload failed. Check your connection and try again.";
  }

  // The bucket is private, so this URL opens nothing by itself. It records which
  // file belongs to the row; the server turns it into a temporary link.
  const fileUrl = bucket.getPublicUrl(path).data.publicUrl;
  const title = file.name.replace(/\.pdf$/i, "").trim() || "Untitled resume";

  const { error: insertError } = await supabase
    .from("resumes")
    .insert({ user_id: user.id, file_url: fileUrl, title, slug: generateSlug(title) });
  if (insertError) {
    console.error("Save error:", insertError.message);
    await bucket.remove([path]); // don't leave a file behind that nothing points to
    return "The resume couldn't be saved. Please try again.";
  }
  return null;
}

export default function UploadButton({ onUploaded }: { onUploaded: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    const problem = await uploadResume(file).catch(() => "Something went wrong. Please try again.");
    input.value = ""; // lets the same file be chosen again
    setUploading(false);
    setError(problem);
    if (!problem) onUploaded();
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Choose a PDF"
        className="hidden"
        onChange={handleFile}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="btn btn-primary"
      >
        <Upload className="h-4 w-4" aria-hidden="true" />
        {uploading ? "Uploading…" : "Upload a resume"}
      </button>
      {error && <p role="alert" className="mt-2 max-w-xs text-sm text-stamp">{error}</p>}
    </div>
  );
}
