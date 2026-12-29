import type { Metadata } from "next";
import type { Phase } from "../../focus";
import type { ThemeName } from "../../theme";
import { PhoneApp } from "../phone-app";
import { SCREENS, type Screen } from "../screens";

export const metadata: Metadata = {
  title: "Revio sur téléphone (prototype B)",
  robots: { index: false, follow: false },
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Prototype: variant B as a phone app, full screen. Open it on a phone, or see it framed on ../telephone. */
export default async function PhoneAppPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const e = first(raw.ecran) as Screen | undefined;
  const screen: Screen = e && SCREENS.includes(e) ? e : "bienvenue";
  const etat = first(raw.etat);
  const phase: Phase | undefined = etat === "seance" ? "running" : etat === "recolte" ? "harvest" : undefined;
  const theme: ThemeName = first(raw.theme) === "dark" ? "dark" : "light";
  return <PhoneApp key={`${screen}-${etat}-${theme}`} screen={screen} phase={phase} theme={theme} />;
}
