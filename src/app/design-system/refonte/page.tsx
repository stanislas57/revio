import type { Metadata } from "next";
import { Refonte } from "./refonte";
import type { ThemeName } from "./theme";
import { VARIANTS, type Variant } from "./variants";

export const metadata: Metadata = {
  title: "Refonte : propositions",
  description:
    "Trois variantes de première visite, Notes et Social, à choisir. Prototype, données inventées.",
  robots: { index: false, follow: false },
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Prototype page (public, not linked from the app): nothing here touches the real screens or the database. */
export default async function RefontePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const v = first(raw.v)?.toUpperCase();
  const variant: Variant = VARIANTS.includes(v as Variant) ? (v as Variant) : "A";
  const theme: ThemeName = first(raw.theme) === "dark" ? "dark" : "light";
  return <Refonte variant={variant} theme={theme} />;
}
