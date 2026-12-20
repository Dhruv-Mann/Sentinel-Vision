import { isUuid } from "./slug.ts";

export const RESUME_BUCKET = "resumes";
const MARKER = `/${RESUME_BUCKET}/`;

/**
 * Work out which storage object a resume row points at.
 *
 * `file_url` is written by the browser, so it is untrusted. The server signs
 * and deletes files with the service-role key, which can reach every user's
 * files. So a path is only returned if it sits in the folder of the user who
 * owns the row. Without that check, someone could save a row pointing at
 * another user's file and have the server hand it over.
 */
export function resumeStoragePath(fileUrl: string, ownerId: string): string | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(fileUrl).pathname);
  } catch {
    return null;
  }

  const start = pathname.indexOf(MARKER);
  if (!pathname.startsWith("/storage/v1/object/") || start === -1) return null;

  const path = pathname.slice(start + MARKER.length);
  const [folder, file, ...rest] = path.split("/");
  if (rest.length > 0 || !isUuid(ownerId) || folder !== ownerId) return null;
  if (!file || !/^[\w-]+\.pdf$/i.test(file)) return null;
  return path;
}
