"use client";

import dynamic from "next/dynamic";

/** PDF.js needs browser APIs, so it is never rendered on the server. */
export default dynamic(() => import("@/components/pdf-viewer"), {
  ssr: false,
  loading: () => <div className="placeholder mt-6 aspect-[1/1.3] w-full" />,
});
