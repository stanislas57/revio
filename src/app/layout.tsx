import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { MOTION_INIT_SCRIPT } from "@/components/layout/motion-script";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Inter for everything, titles included (charter bêta 01, page 3). Variable font (100-900, SIL OFL),
// self-hosted at build by next/font.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Revio", template: "%s · Revio" },
  description:
    "Calcule ta moyenne et la note à viser au prochain contrôle. Et aussi : sessions Focus, agenda et amis.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#14141e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} h-full antialiased`}>
      <head>
        {/* Applies "Réduire les animations" before the first paint (static, no user data). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
