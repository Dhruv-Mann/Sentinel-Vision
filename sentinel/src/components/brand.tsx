import Link from "next/link";

/** Two stacked sheets: the resume you send and the copy you keep. */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="11" y="8" width="17" height="21" rx="2" className="fill-canary" />
      <rect x="4" y="3" width="17" height="21" rx="2" className="fill-ink" />
      <path d="M8 9h9M8 13h9M8 17h5" className="stroke-sheet" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight [font-stretch:82%]">
      <BrandMark />
      Sentinel Vision
    </Link>
  );
}
