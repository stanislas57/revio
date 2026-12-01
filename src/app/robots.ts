import type { MetadataRoute } from "next";
import { PROTECTED_PREFIXES } from "@/lib/routes";
import { siteUrl } from "@/lib/site";

/** Index the public pages only; signed-in screens, invites and internal pages stay out. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        ...PROTECTED_PREFIXES,
        "/notes",
        "/connexion",
        "/mot-de-passe-oublie",
        "/nouveau-mot-de-passe",
        "/auth",
        "/invite",
        "/design-system",
      ],
    },
    sitemap: new URL("/sitemap.xml", base).toString(),
  };
}
