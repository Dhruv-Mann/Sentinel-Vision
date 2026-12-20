"use client";

import { useEffect } from "react";
import MessagePage from "@/components/message-page";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage
      title="This page didn't load"
      text="Something failed on our side. Reloading usually fixes it."
    >
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
        Reload the page
      </button>
    </MessagePage>
  );
}
