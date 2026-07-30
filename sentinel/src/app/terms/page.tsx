import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Terms of Service – Sentinel Vision",
  description: "Terms of Service governing the use of Sentinel Vision resume analytics.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-neutral-950 text-zinc-100">
      <nav className="page-frame pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-500 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </nav>

      <main className="page-frame max-w-4xl py-10">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
            <FileText className="h-5 w-5" />
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Terms of Service</h1>
        </div>

        <p className="mt-3 text-xs text-zinc-500">Last updated: July 30, 2026</p>

        <section className="mt-8 space-y-8 text-sm text-zinc-300 leading-7">
          <article>
            <h2 className="text-lg font-bold text-white mb-2">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Sentinel Vision (&quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">2. Acceptable Use Policy</h2>
            <p className="mb-2">You agree not to upload or share content that:</p>
            <ul className="list-disc pl-5 space-y-1 text-zinc-400">
              <li>Contains malware, phishing links, or unauthorized executable code.</li>
              <li>Infringes on intellectual property rights or confidentiality agreements.</li>
              <li>Violates applicable local, national, or international privacy laws.</li>
            </ul>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">3. User Responsibilities</h2>
            <p>
              Resume owners are solely responsible for the content uploaded to Sentinel Vision. You warrant that you have the right to distribute uploaded documents and that doing so does not violate third-party rights.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">4. Disclaimer &amp; Limitation of Liability</h2>
            <p>
              Sentinel Vision is provided &quot;AS IS&quot; without warranties of any kind. We do not guarantee uninterrupted availability, data loss prevention, or 100% precision of geolocation data. In no event shall Sentinel Vision be liable for indirect, incidental, or consequential damages.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">5. Changes to Terms</h2>
            <p>
              We reserve the right to update these terms at any time. Continued use of the Service following modifications constitutes acceptance of the revised terms.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
