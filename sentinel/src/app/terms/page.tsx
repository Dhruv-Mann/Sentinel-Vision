import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The rules for using Sentinel Vision.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 20, 2026">
      <p>
        These terms cover your use of Sentinel Vision, a free service run by Dhruv Mann. By creating
        an account or using the site you agree to them. If you don&apos;t agree, please don&apos;t use it.
      </p>

      <h2>Your account</h2>
      <p>
        You must be at least 16. Keep your password to yourself, because you are responsible for
        what happens under your account.
      </p>

      <h2>What you upload</h2>
      <p>
        Your documents stay yours. You let us store them and show them to people who open your link,
        and nothing more. Only upload documents you have the right to share. You may not upload or
        share anything that:
      </p>
      <ul>
        <li>contains malware, or tries to trick people into giving up passwords or money</li>
        <li>breaks copyright or a confidentiality agreement</li>
        <li>contains someone else&apos;s personal information without their permission</li>
        <li>is illegal where you live or where it is read</li>
      </ul>

      <h2>Using view records fairly</h2>
      <p>
        View records show that a resume was opened, not by whom. Don&apos;t use them to try to identify,
        pressure or harass anyone. Don&apos;t tamper with the service, send it fake views, or try to
        reach other people&apos;s data.
      </p>

      <h2>Ending things</h2>
      <p>
        You can delete your resumes at any time, and ask us to delete your account. We may remove
        content or close accounts that break these terms.
      </p>

      <h2>No guarantees</h2>
      <p>
        The service is provided as it is, without warranties of any kind. It may be unavailable, and
        locations, devices and reading times are estimates that can be wrong or missing. Keep your
        own copy of your documents. As far as the law allows, we are not liable for indirect or
        consequential losses from using the service.
      </p>

      <h2>Privacy</h2>
      <p>
        The <Link href="/privacy" className="text-link">privacy policy</Link> explains what we record and why.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If these terms change, the new version appears here with a new date. Questions go
        to <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
