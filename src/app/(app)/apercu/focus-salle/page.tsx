import type { Metadata } from "next";
import { PreviewFocusSalle } from "@/modules/preview/focus-salle";

export const metadata: Metadata = { title: "Aperçu : focus salle", robots: { index: false, follow: false } };

export default function Page() {
  return <PreviewFocusSalle />;
}
