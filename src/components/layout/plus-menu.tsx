"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Bell,
  BookOpen,
  ChartLine,
  LogOut,
  Medal,
  Moon,
  Settings,
  Sun,
  Swords,
  Trophy,
  UserRound,
  UsersRound,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ShellProfile } from "./main-nav";

const noopSubscribe = () => () => {};

const LINKS = [
  { href: "/profil", label: "Mon profil et mon niveau", icon: UserRound },
  { href: "/profil/trophees", label: "Trophées", icon: Trophy },
  { href: "/profil/statistiques", label: "Statistiques", icon: ChartLine },
  { href: "/social/classement", label: "Classement entre amis", icon: Medal },
  { href: "/social/duels", label: "Duels", icon: Swords },
  { href: "/social/fiches", label: "Fiches", icon: BookOpen },
  { href: "/social?onglet=groupes", label: "Groupes", icon: UsersRound },
  { href: "/profil#reglages", label: "Réglages", icon: Settings },
] as const;

const ITEM = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-[15px]";

/**
 * « TOI », on the right of the header (variant B, D-94): everything that has no tab, in one menu. The theme and
 * signing out are here too, so the header keeps only the brand, the page title and this button.
 */
export function PlusMenu({ profile }: { profile: ShellProfile }) {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const next = hydrated && resolvedTheme === "dark" ? "light" : "dark";
  const unread = profile.unread ?? 0;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Plus : profil, trophées, classement, réglages (${profile.name})`}
        className="relative grid size-11 place-items-center rounded-full bg-revio-lilac font-heading text-sm font-bold text-brand-soft-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
      >
        TOI
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-revio-social"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-72 rounded-2xl p-2">
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block font-heading text-base font-bold">{profile.name}</span>
          <span className="block text-xs font-normal text-revio-text-readable">
            Niveau {profile.level} · {profile.subtitle}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={ITEM}>
          <Link href="/social/notifications">
            <Bell aria-hidden />
            Notifications
            {unread > 0 && (
              <span className="ml-auto rounded-full bg-revio-social px-2 text-xs font-bold text-white">
                {unread}
              </span>
            )}
          </Link>
        </DropdownMenuItem>
        {LINKS.map((l) => (
          <DropdownMenuItem key={l.href} asChild className={ITEM}>
            <Link href={l.href}>
              <l.icon aria-hidden />
              {l.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className={ITEM} onSelect={() => setTheme(next)}>
          {next === "dark" ? <Moon aria-hidden /> : <Sun aria-hidden />}
          {next === "dark" ? "Passer en mode sombre" : "Passer en mode clair"}
        </DropdownMenuItem>
        <form action="/auth/deconnexion" method="post">
          <DropdownMenuItem asChild className={ITEM}>
            <button type="submit" className="w-full">
              <LogOut aria-hidden />
              Se déconnecter
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
