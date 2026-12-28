import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // OCR engine copied from node_modules (scripts/copy-ocr-assets.mjs).
    "public/ocr/**",
    // Local folders ignored by git (worktrees, agent skills, marketing work).
    ".claude/**",
    ".agents/**",
    "pub-revio/**",
    "seo-complet/**",
    "seo-revio/**",
    "equipe-test-rapports/**",
  ]),
]);

export default eslintConfig;
