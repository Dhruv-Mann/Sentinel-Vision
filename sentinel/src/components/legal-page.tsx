import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="frame">
        <article className="sheet prose mx-auto mt-4 max-w-3xl px-6 py-10 leading-relaxed sm:px-12 sm:py-14">
          <h1 className="text-4xl">{title}</h1>
          <p className="text-sm text-muted">Last updated {updated}</p>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
