import type { Metadata } from "next";
import LegalPage from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Sentinel Vision records when a resume is opened, why, and how to have it deleted.",
};

export default function PrivacyPage() {
  const contact = <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">{CONTACT_EMAIL}</a>;

  return (
    <LegalPage title="Privacy policy" updated="December 20, 2026">
      <p>
        Sentinel Vision lets people share a resume as a link and see when it is opened. It is run by
        Dhruv Mann, who is responsible for the data described here. Write to {contact} with any
        question or request.
      </p>

      <h2>If you open someone&apos;s resume</h2>
      <p>We record one entry for the person who shared the resume. It contains:</p>
      <ul>
        <li>the date and time, and how long the page was on your screen</li>
        <li>an approximate location (city and country), which our host works out from your IP address</li>
        <li>your browser, operating system and type of device</li>
      </ul>
      <p>
        We do not store your IP address, name or email, and we set no cookies on resume pages. Your
        IP address is only held briefly in the server&apos;s memory, to stop abuse, and then discarded.
      </p>
      <p>
        <strong>Opting out.</strong> If your browser sends a Do Not Track or Global Privacy Control
        signal, nothing is recorded. The resume works the same either way.
      </p>

      <h2>If you have an account</h2>
      <ul>
        <li>your email address, and your password in hashed form</li>
        <li>the PDFs you upload, with their titles, link addresses and expiry dates</li>
        <li>the record of when each of your resumes was opened</li>
      </ul>
      <p>
        Your PDF can be read by anyone who has its link, until the link expires or you turn it off.
        Think about that before including a home address or an ID number. We ask search engines not
        to list resume pages.
      </p>
      <p>We may email you when one of your resumes is opened. Write to us to stop those emails.</p>

      <h2>Cookies</h2>
      <p>
        When you sign in we set cookies that keep you signed in. They are strictly necessary, and
        they are the only cookies we use. There are no advertising or third-party tracking cookies.
      </p>

      <h2>Why we are allowed to do this</h2>
      <p>
        Under the GDPR, we handle account data to provide the service you signed up for (Article
        6(1)(b)). We record resume views on the basis of legitimate interest (Article 6(1)(f)):
        people who share a resume have a fair interest in knowing whether it was read, and we keep
        the record small so that it does not identify the reader. You can object at any time.
      </p>

      <h2>Who else handles the data</h2>
      <ul>
        <li><strong>Vercel</strong> hosts the site. Like any host, it handles IP addresses and keeps short-lived server logs.</li>
        <li><strong>Supabase</strong> stores accounts, PDFs and view records.</li>
        <li><strong>Resend</strong> delivers the emails about opened resumes.</li>
      </ul>
      <p>
        These companies may process data outside your country, including in the United States. We do
        not sell personal data or share it for advertising.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep view records as long as the resume they belong to. Deleting a resume from your
        dashboard removes the PDF and all of its view records straight away. Backups kept by our
        database provider expire on their own schedule.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask for a copy of your data, have it corrected or deleted, object to how it is used,
        or ask for your whole account to be deleted. Write to {contact} from the address on your
        account and we will answer within 30 days. If you opened a resume, tell us which one and
        roughly when, because we do not know who you are. You can also complain to your local data
        protection authority. These rights apply to everyone, including people covered by the CCPA.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, the new version appears here with a new date.</p>
    </LegalPage>
  );
}
