// Copies the fonts, character maps and decoders PDF.js loads on demand into
// public/, so the viewer never contacts a third-party CDN. Without them, PDFs
// with non-embedded fonts or Chinese, Japanese or Korean text lose characters.
import { cpSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const source = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
const target = join(import.meta.dirname, "..", "public", "pdfjs");

rmSync(target, { recursive: true, force: true });
for (const folder of ["cmaps", "standard_fonts", "wasm"]) {
  cpSync(join(source, folder), join(target, folder), { recursive: true });
}
