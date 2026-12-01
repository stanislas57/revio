/**
 * Public URL of the site, used for absolute links (sitemap, canonical URLs, Open Graph).
 * Order: NEXT_PUBLIC_SITE_URL (custom domain), then the production URL Vercel injects at build
 * time, then localhost.
 */
export function siteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}

/** Public pages meant to be indexed by search engines. */
export const PUBLIC_PAGES = [
  "/",
  "/calculateur/note-a-viser",
  "/guides/calculer-moyenne-coefficients",
] as const;
