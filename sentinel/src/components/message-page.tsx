import { BrandMark } from "@/components/brand";

/** Full-page message, for things like "not found" and "link turned off". */
export default function MessagePage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="frame flex min-h-dvh items-center justify-center py-12">
      <div className="sheet w-full max-w-md p-8">
        <BrandMark />
        <h1 className="mt-6 text-3xl">{title}</h1>
        <p className="mt-3 leading-relaxed text-muted">{text}</p>
        {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
      </div>
    </main>
  );
}
