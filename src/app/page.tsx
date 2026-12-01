import type { Metadata } from "next";
import { CtaBand } from "@/modules/landing/components/cta-band";
import { Faq } from "@/modules/landing/components/faq";
import { Hero } from "@/modules/landing/components/hero";
import { NotesFocus } from "@/modules/landing/components/notes-focus";
import { Pillars } from "@/modules/landing/components/pillars";
import { Preview } from "@/modules/landing/components/preview";
import { SiteFooter } from "@/modules/landing/components/site-footer";
import { SiteHeader } from "@/modules/landing/components/site-header";
import "@/modules/landing/landing.css";

export const metadata: Metadata = {
  title: { absolute: "Revio : calcule ta moyenne et la note à viser" },
  description:
    "Calcule ta moyenne et la note à viser à ta prochaine évaluation pour atteindre ton objectif de l'année. Version de démonstration.",
};

export default function LandingPage() {
  return (
    <div id="top" className="landing-root text-center">
      <SiteHeader />
      <main>
        <div className="landing-hero-bg">
          <Hero />
        </div>
        <NotesFocus />
        <Pillars />
        <Preview />
        <Faq />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
