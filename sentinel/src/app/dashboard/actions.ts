"use server";

import { isUuid } from "@/lib/slug";
import { RESUME_BUCKET, resumeStoragePath } from "@/lib/storage-path";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createSupabaseServer } from "@/lib/supabase-server";

/**
 * Delete a resume: the PDF, the row and (by cascade) its analytics.
 *
 * The file goes first. If a later step fails the user can simply try again,
 * whereas deleting the row first could leave a PDF behind that nobody can see
 * or remove.
 */
export async function deleteResume(id: string): Promise<{ ok: boolean }> {
  // Server Actions are public endpoints, so check the input and the user here.
  if (!isUuid(id)) return { ok: false };

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: resume } = await supabase
    .from("resumes")
    .select("id, user_id, file_url")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!resume) return { ok: false };

  const path = resumeStoragePath(resume.file_url, user.id);
  if (path) {
    const { error } = await supabaseAdmin.storage.from(RESUME_BUCKET).remove([path]);
    if (error) {
      console.error("Delete file error:", error.message);
      return { ok: false };
    }
  }

  const { error } = await supabase.from("resumes").delete().eq("id", id).eq("user_id", user.id);
  if (error) {
    console.error("Delete resume error:", error.message);
    return { ok: false };
  }
  return { ok: true };
}
