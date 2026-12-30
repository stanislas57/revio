import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { MOTION_INIT_SCRIPT } from "@/components/layout/motion-script";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { siteUrl } from "@/lib/site";
import { PageViewTracker } from "@/modules/admin/components/page-view-tracker";
import { LegalFooter } from "@/modules/legal/components/legal-links";
import "./globals.css";

// Inter for the running text (variable font, SIL OFL) and, since D-33, Space Grotesk for the titles, the figures
// and the big buttons, as in the design (SIL OFL). Both are self-hosted at build by next/font: no request to
// Google when the site is visited.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Revio", template: "%s · Revio" },
  description:
    "Calcule ta moyenne et la note à viser au prochain contrôle. Et aussi : sessions Focus, conseils de révision et amis.",
  // Added to the home screen (D-137): full screen, its own name under the icon.
  appleWebApp: { capable: true, title: "Revio", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1716" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <head>
        {/* Applies "Réduire les animations" before the first paint (static, no user data). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground">
        <ThemeProvider>
          {children}
          <LegalFooter />
          <Toaster />
          {/* Founders' audience figures (/admin/audience): page path only, no cookie, no third party. */}
          <PageViewTracker />
        </ThemeProvider>
      </body>
    </html>
  );
}
