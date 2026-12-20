import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// next/font downloads the font at build time, so visitors never contact Google.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: { default: "Sentinel Vision", template: "%s | Sentinel Vision" },
  description:
    "Share your resume as a link and see when it is opened, roughly where, on what device and for how long.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e4e6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#15162f" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Render every page per request. The CSP nonce set in src/proxy.ts changes
  // each time, so pages built ahead of time would have their scripts blocked.
  await connection();

  return (
    <html lang="en" className={archivo.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
