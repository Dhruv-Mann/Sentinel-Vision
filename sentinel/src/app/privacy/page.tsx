import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy – Sentinel Vision",
  description: "Learn how Sentinel Vision collects, processes, and protects your data in accordance with GDPR and CCPA regulations.",
};

export default function PrivacyPage() {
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
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
        </div>

        <p className="mt-3 text-xs text-zinc-500">Last updated: July 30, 2026</p>

        <section className="mt-8 space-y-8 text-sm text-zinc-300 leading-7">
          <article>
            <h2 className="text-lg font-bold text-white mb-2">1. Introduction</h2>
            <p>
              Sentinel Vision (&quot;Sentinel&quot;, &quot;we&quot;, &quot;our&quot;) provides a privacy-first resume sharing and document engagement analytics platform. We take data protection seriously and adhere to the General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA/CPRA), and the ePrivacy Directive.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">2. Data We Collect &amp; How It Is Anonymized</h2>
            <p className="mb-3">
              When a visitor views a public resume link shared via Sentinel, we collect minimal, aggregate engagement analytics to inform the document owner:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-zinc-400">
              <li>
                <strong className="text-zinc-200">Anonymized IP Address:</strong> IP addresses are truncated at the time of processing (e.g. host octets are zeroed out: <code className="text-emerald-400 font-mono">192.168.1.0</code>). We <strong>never</strong> store raw or unmasked IP addresses in our database.
              </li>
              <li>
                <strong className="text-zinc-200">Approximate Geolocation:</strong> City and country resolved from the anonymized IP or secure edge deployment headers.
              </li>
              <li>
                <strong className="text-zinc-200">Technical Context:</strong> Device type (desktop, mobile, tablet), browser type, and operating system.
              </li>
              <li>
                <strong className="text-zinc-200">Engagement Metrics:</strong> Document viewing duration and timestamp.
              </li>
            </ul>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">3. Do Not Track (DNT) &amp; Global Privacy Control (GPC)</h2>
            <p>
              We honor browser privacy signals. If your browser sends a <strong className="text-emerald-400">Do Not Track (DNT: 1)</strong> header or has <strong className="text-emerald-400">Global Privacy Control (GPC)</strong> enabled, Sentinel immediately disables all client-side tracking and logs zero view events.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">4. Legal Basis for Processing (GDPR Art. 6)</h2>
            <p>
              We process analytics data based on <strong className="text-zinc-200">Legitimate Interest (Art. 6(1)(f) GDPR)</strong> to provide resume owners with aggregated engagement metrics, prevent abusive service automation, and protect infrastructure security.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">5. Sub-Processors &amp; Data Storage</h2>
            <p className="mb-2">We utilize trusted cloud service providers for application hosting and analytics delivery:</p>
            <ul className="list-disc pl-5 space-y-1 text-zinc-400">
              <li><strong className="text-zinc-200">Supabase Inc.</strong> – PostgreSQL database and authentication infrastructure.</li>
              <li><strong className="text-zinc-200">Resend Inc.</strong> – Transactional email notification service.</li>
            </ul>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">6. Data Subject Rights &amp; Erasure</h2>
            <p>
              Under GDPR and CCPA, you have the right to request access to or erasure of your personal data. Because we do not store raw IP addresses or persistent tracking cookies, view events are fully anonymized. If you wish to delete a resume or associated analytics, deleting your account or resume will permanently purge all related data.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-bold text-white mb-2">7. Contact</h2>
            <p>
              For privacy inquiries or data subject access requests, please open an issue or reach out via our official code repository.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
