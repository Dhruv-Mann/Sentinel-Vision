import type { Metadata } from "next";
import Link from "next/link";
import MessagePage from "@/components/message-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePage
      title="There is nothing at this address"
      text="The link may be mistyped, or the resume behind it was deleted. If someone sent it to you, ask them for a new one."
    >
      <Link href="/" className="btn btn-primary">Go to the home page</Link>
    </MessagePage>
  );
}
