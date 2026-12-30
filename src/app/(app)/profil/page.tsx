import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CelebrationToggle } from "@/components/layout/celebration-preference";
import { MotionToggle } from "@/components/layout/motion-preference";
import { PageHeader } from "@/components/layout/page-header";
import { LegalSettingsLinks } from "@/modules/legal/components/legal-settings-links";
import { LevelLadder } from "@/modules/gamification/components/level-ladder";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { InstallApp } from "@/modules/profile/components/install-app";
import { IdentityCard } from "@/modules/profile/components/identity-card";
import { MyData } from "@/modules/profile/components/my-data";
import { ProfileForm } from "@/modules/profile/components/profile-form";
import { EducationDetailsForm } from "@/modules/profile/components/education-details-form";
import { SchoolPicker } from "@/modules/profile/components/school-picker";
import { loadMyEducation } from "@/modules/profile/server/school";
import { requireUser } from "@/lib/auth";
import { SettingsForm } from "@/modules/profile/components/settings-form";
import { SETTINGS_MESSAGES } from "@/modules/profile/domain/settings-messages";
import { getMyProfile, getMySettings } from "@/modules/profile/server/queries";
import { SettingsFold } from "@/modules/profile/components/settings-fold";
import { ReminderSettings } from "@/modules/profile/components/reminder-settings";
import { getMyReminder, vapidPublicKey } from "@/modules/profile/server/reminders";
import { hourLabel } from "@/modules/profile/domain/reminders";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const { supabase, user } = await requireUser();
  const [profile, stats, settings, education, reminder] = await Promise.all([
    getMyProfile(),
    getMyGamification(),
    getMySettings(),
    loadMyEducation(supabase, user.id),
    getMyReminder(),
  ]);

  // Passe de finition (D-136): one identity card, three links, three groups of settings. Nothing is removed: the
  // settings are grouped, and every `/profil#…` address still opens its place (the folds open on an inner id).
  return (
    <>
      <PageHeader title="Profil" />
      <div className="space-y-5">
        <IdentityCard
          username={profile.username}
          displayName={profile.displayName}
          level={stats.level}
          streakDays={stats.streak.currentDays}
        />

        <div className="divide-y divide-revio-lilac-line overflow-hidden rounded-3xl border-[1.5px] border-revio-lilac-line bg-card">
          <nav aria-label="Trophées et statistiques" className="divide-y divide-revio-lilac-line">
            {[
              { href: "/profil/trophees", emoji: "🏆", title: "Trophées" },
              { href: "/profil/statistiques", emoji: "📊", title: "Statistiques" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex min-h-14 items-center gap-3 px-5 font-heading text-base font-bold outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                <span aria-hidden>{l.emoji}</span>
                <span className="flex-1">{l.title}</span>
                <ChevronRight aria-hidden className="size-5 text-revio-text-readable" />
              </Link>
            ))}
          </nav>
          <SettingsFold
            plain
            id="niveaux"
            title="🪜 Tous les niveaux"
            hint="Seuils provisoires, susceptibles d'évoluer"
          >
            <LevelLadder currentLevel={stats.level.current.number} />
          </SettingsFold>
        </div>

        <section
          aria-labelledby="settings-title"
          className="divide-y divide-revio-lilac-line overflow-hidden rounded-3xl border-[1.5px] border-revio-lilac-line bg-card"
        >
          <h2 id="settings-title" className="sr-only">
            Mes réglages
          </h2>

          <SettingsFold plain id="mon-compte" title="Mon compte" hint="Pseudo, nom affiché, e-mail">
            <p className="text-sm text-revio-text-readable">
              Ton e-mail : <span className="font-semibold break-all">{profile.email}</span> (visible par toi
              seul). Tes notes et matières ne sont jamais visibles par tes amis.
            </p>
            <ProfileForm username={profile.username ?? ""} displayName={profile.displayName} />
          </SettingsFold>

          <SettingsFold
            plain
            id="preferences"
            title="Préférences"
            hint={`Rappel${reminder.enabled ? ` (vers ${hourLabel(reminder.hour)})` : ""}, partage, animations, mes informations`}
          >
            <section id="rappel" aria-labelledby="rappel-title" className="scroll-mt-20 space-y-3">
              <h3 id="rappel-title" className="font-heading text-base font-bold">
                Rappel quotidien
              </h3>
              <ReminderSettings reminder={reminder} vapidKey={vapidPublicKey()} />
            </section>
            <section id="installer" aria-labelledby="installer-title" className="scroll-mt-20 space-y-3">
              <h3 id="installer-title" className="font-heading text-base font-bold">
                Revio sur ton écran d&apos;accueil
              </h3>
              <InstallApp variant="settings" />
            </section>
            <section id="reglages" aria-labelledby="reglages-title" className="scroll-mt-20 space-y-3">
              <h3 id="reglages-title" className="font-heading text-base font-bold">
                Partage et séances
              </h3>
              <p className="text-sm text-revio-text-readable">{SETTINGS_MESSAGES.description}</p>
              <SettingsForm settings={settings} />
            </section>
            <section id="apparence" aria-labelledby="apparence-title" className="scroll-mt-20 space-y-3">
              <h3 id="apparence-title" className="font-heading text-base font-bold">
                Animations
              </h3>
              <p className="text-sm text-revio-text-readable">
                Les animations et les célébrations de l&apos;interface (enregistrées sur cet appareil).
              </p>
              <div className="space-y-8">
                <MotionToggle />
                <CelebrationToggle />
              </div>
            </section>
            <section
              id="mes-informations"
              aria-labelledby="mes-informations-title"
              className="scroll-mt-20 space-y-3"
            >
              <h3 id="mes-informations-title" className="font-heading text-base font-bold">
                Mes informations
              </h3>
              <p className="text-sm text-revio-text-readable">
                École, niveau, sexe (facultatif). Demandés à l&apos;inscription, modifiables ici. Visibles par
                toi seul, jamais par tes amis.
              </p>
              {education.unavailable ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Tes informations d&apos;études ne sont pas disponibles pour le moment. Rien n&apos;est perdu
                  : réessaie un peu plus tard.
                </p>
              ) : (
                <div className="space-y-10">
                  <section id="ecole" aria-labelledby="ecole-title" className="scroll-mt-20 space-y-4">
                    <h4 id="ecole-title" className="text-lg font-extrabold">
                      Mon école
                    </h4>
                    <SchoolPicker current={education.school} currentCustomName={education.customSchoolName} />
                  </section>
                  <EducationDetailsForm studyLevel={education.studyLevel} gender={education.gender} />
                </div>
              )}
            </section>
          </SettingsFold>

          <SettingsFold
            plain
            id="confidentialite"
            title="Confidentialité"
            hint="Mes données, informations légales"
          >
            <MyData bare />
            <section
              id="informations-legales"
              aria-labelledby="informations-legales-title"
              className="scroll-mt-20 space-y-3"
            >
              <h3 id="informations-legales-title" className="font-heading text-base font-bold">
                Informations légales
              </h3>
              <LegalSettingsLinks />
            </section>
          </SettingsFold>
        </section>
      </div>
    </>
  );
}
