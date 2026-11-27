// Copies runtime files that libraries load by URL into public/, so the apps use their own copies (no CDN):
// - public/ort: the ONNX runtime for the built-in Kokoro voices (desktop/web)
// - public/pdf: the pdf.js worker for importing PDFs
// Runs before every `npm run build` (prebuild).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const copies = [
  ["node_modules/@huggingface/transformers/dist", "public/ort", ["ort-wasm-simd-threaded.jsep.mjs", "ort-wasm-simd-threaded.jsep.wasm"]],
  ["node_modules/pdfjs-dist/build", "public/pdf", ["pdf.worker.min.mjs"]],
];
for (const [from, to, files] of copies) {
  mkdirSync(join(root, to), { recursive: true });
  for (const f of files) copyFileSync(join(root, from, f), join(root, to, f));
}
console.log("runtime files copied");
