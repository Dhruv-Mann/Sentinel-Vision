"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { useTracking } from "@/hooks/use-tracking";

// Bundled with the app. Loading it from a CDN would run third-party code on
// this page and send every viewer's IP address to that CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// Outside the component: a new object on each render would reload the PDF.
const PDF_OPTIONS = {
  cMapUrl: "/pdfjs/cmaps/",
  standardFontDataUrl: "/pdfjs/standard_fonts/",
  wasmUrl: "/pdfjs/wasm/",
  // One request up front, so nothing is fetched after the signed URL expires.
  disableRange: true,
};

interface PdfViewerProps {
  fileUrl: string;
  resumeId: string;
}

export default function PdfViewer({ fileUrl, resumeId }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);

  useTracking(resumeId);

  // Fit the page to the screen, including when a phone is turned.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const placeholder = <div className="placeholder aspect-[1/1.3] w-full" />;

  return (
    <div ref={containerRef} className="mt-6">
      <Document
        file={fileUrl}
        options={PDF_OPTIONS}
        onLoadSuccess={({ numPages }) => setPageCount(numPages)}
        onLoadError={(error) => console.error("PDF load error:", error)}
        loading={placeholder}
        externalLinkTarget="_blank"
        externalLinkRel="noopener noreferrer"
        error={
          <div role="alert" className="sheet p-8 text-center">
            <p className="font-semibold">The resume didn&apos;t load</p>
            <p className="mt-1 text-muted">Reload the page to try again.</p>
          </div>
        }
      >
        {width && (
          <Page
            pageNumber={pageNumber}
            width={width}
            loading={placeholder}
            className="overflow-hidden rounded-[3px] shadow-sheet"
          />
        )}
      </Document>

      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-4">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => setPageNumber((page) => page - 1)}
            disabled={pageNumber <= 1}
            className="btn btn-quiet w-11 px-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span aria-live="polite" className="text-sm font-semibold tabular-nums">
            Page {pageNumber} of {pageCount}
          </span>
          <button
            type="button"
            aria-label="Next page"
            onClick={() => setPageNumber((page) => page + 1)}
            disabled={pageNumber >= pageCount}
            className="btn btn-quiet w-11 px-0"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </nav>
      )}
    </div>
  );
}
