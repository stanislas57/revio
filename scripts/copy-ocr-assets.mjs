// Copies the OCR engine (tesseract.js) and its French data from node_modules to public/ocr, so that the browser
// loads them from Revio itself and not from a CDN: a picture's text is read without any request to another site.
// Run before `dev` and `build` (package.json). public/ocr is not committed.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const root = createRequire(import.meta.url);
const dir = (pkg, from = root) => dirname(from.resolve(`${pkg}/package.json`));
const tesseract = dir("tesseract.js");
const core = dir("tesseract.js-core", createRequire(join(tesseract, "package.json")));
const out = new URL("../public/ocr/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

copyFileSync(join(tesseract, "dist/worker.min.js"), join(out, "worker.min.js"));
// LSTM-only engine (the one Revio uses), in the three builds the worker picks from according to the browser.
for (const f of [
  "tesseract-core-lstm.wasm.js",
  "tesseract-core-simd-lstm.wasm.js",
  "tesseract-core-relaxedsimd-lstm.wasm.js",
]) {
  copyFileSync(join(core, f), join(out, f));
}
copyFileSync(
  join(dir("@tesseract.js-data/fra"), "4.0.0_best_int/fra.traineddata.gz"),
  join(out, "fra.traineddata.gz"),
);
console.log("OCR files copied to public/ocr");
