import type { Metadata } from "next";
import { PreviewFocusAmbiance } from "@/modules/preview/focus-ambiance";

export const metadata: Metadata = {
  title: "Aperçu : focus ambiance",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PreviewFocusAmbiance />;
}
