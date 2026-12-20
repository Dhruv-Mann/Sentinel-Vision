import Link from "next/link";
import Brand from "@/components/brand";
import SessionLink from "@/components/session-link";

export const REPO_URL = "https://github.com/Dhruv-Mann/Sentinel-Vision";
export const CONTACT_EMAIL = "dhruvmann139@gmail.com";

export function SiteHeader() {
  return (
    <header className="frame flex items-center justify-between gap-4 py-5">
      <Brand />
      <SessionLink />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="frame flex flex-col gap-3 py-10 text-sm text-muted sm:flex-row sm:justify-between">
      <p>Built by Dhruv Mann</p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/privacy" className="text-link">Privacy</Link>
        <Link href="/terms" className="text-link">Terms</Link>
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-link">
          Source on GitHub
        </a>
      </nav>
    </footer>
  );
}
