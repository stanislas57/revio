import type { Metadata } from "next";
import Link from "next/link";
import { Sprout } from "lucide-react";
import { BarChart3, Trophy, TreePine } from "lucide-react";
import { CelebrationToggle } from "@/components/layout/celebration-preference";
import { MotionToggle } from "@/components/layout/motion-preference";
import { LinkCard } from "@/components/revio/link-card";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { LegalSettingsLinks } from "@/modules/legal/components/legal-settings-links";
import { LevelCard } from "@/modules/gamification/components/level-card";
import { LevelLadder } from "@/modules/gamification/components/level-ladder";
import { StreakPanel } from "@/modules/gamification/components/streak-panel";
import { getMyGamification } from "@/modules/gamification/server/queries";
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
import { ForestCard } from "@/modules/forest/components/forest-card";
import { getMyForest } from "@/modules/forest/server/queries";
import { SectionLinks } from "@/modules/social/components/section-links";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const { supabase, user } = await requireUser();
  const [profile, stats, settings, education, forest, reminder] = await Promise.all([
    getMyProfile(),
    getMyGamification(),
    getMySettings(),
    loadMyEducation(supabase, user.id),
    // The forest is an extra of the profile: if it cannot be read, the rest of the page still opens.
    getMyForest().catch(() => null),
    getMyReminder(),
  ]);

  return (
    <>
      <PageHeader title="Profil" description="Ta progression et ton identité visible par tes amis." />
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <LinkCard href="#niveaux" label="Voir tous les niveaux">
            <LevelCard level={stats.level} />
          </LinkCard>
          <LinkCard href="/profil/statistiques" label="Voir mes statistiques" className="self-start">
            <StreakPanel streak={stats.streak} days={stats.days} />
          </LinkCard>
        </div>
        {stats.sessionsCount === 0 && (
          <EmptyState
            icon={Sprout}
            title="Ta progression démarre avec ta première séance"
            description="Ton niveau, ta série et ton temps révisé se remplissent dès ta première séance Focus. Tes amis verront ton niveau, jamais tes notes."
          >
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild className="min-h-11">
                <Link href="/focus">Lance ta première séance</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/social#ajouter-ami">Ajoute ton premier ami</Link>
              </Button>
            </div>
          </EmptyState>
        )}
        <ForestCard trees={forest} />

        <SectionLinks
          label="Trophées et statistiques"
          links={[
            {
              href: "/profil/foret",
              title: "Ma forêt",
              description: "Un arbre pour chaque séance.",
              icon: TreePine,
            },
            {
              href: "/profil/trophees",
              title: "Trophées",
              description: "Tes succès, en cours et à débloquer.",
              icon: Trophy,
            },
            {
              href: "/profil/statistiques",
              title: "Statistiques",
              description: "Temps par jour, par matière, régularité.",
              icon: BarChart3,
            },
          ]}
        />

        <SettingsFold id="niveaux" title="Tous les niveaux" hint="Seuils provisoires, susceptibles d'évoluer">
          <LevelLadder currentLevel={stats.level.current.number} />
        </SettingsFold>

        <section aria-labelledby="settings-title" className="space-y-3">
          <h2 id="settings-title" className="text-xl font-extrabold">
            Mes réglages
          </h2>

          <SettingsFold id="mon-compte" title="Mon compte" hint={profile.email}>
            <p className="text-sm text-revio-text-readable">
              Tes notes et matières ne sont jamais visibles par tes amis.
            </p>
            <ProfileForm username={profile.username ?? ""} displayName={profile.displayName} />
          </SettingsFold>

          <SettingsFold
            id="mes-informations"
            title="Mes informations"
            hint="École, niveau, sexe (facultatif)"
          >
            <p className="text-sm text-revio-text-readable">
              Demandés à l&apos;inscription, modifiables ici. Visibles par toi seul, jamais par tes amis.
            </p>
            {education.unavailable ? (
              <p role="status" className="text-sm text-muted-foreground">
                Tes informations d&apos;études ne sont pas disponibles pour le moment. Rien n&apos;est perdu :
                réessaie un peu plus tard.
              </p>
            ) : (
              <div className="space-y-10">
                <section id="ecole" aria-labelledby="ecole-title" className="scroll-mt-20 space-y-4">
                  <h3 id="ecole-title" className="text-xl font-extrabold">
                    Mon école
                  </h3>
                  <SchoolPicker current={education.school} currentCustomName={education.customSchoolName} />
                </section>
                <EducationDetailsForm studyLevel={education.studyLevel} gender={education.gender} />
              </div>
            )}
          </SettingsFold>

          <SettingsFold id="apparence" title="Apparence" hint="Animations">
            <p className="text-sm text-revio-text-readable">
              Les animations et les célébrations de l&apos;interface (enregistrées sur cet appareil).
            </p>
            <div className="space-y-8">
              <MotionToggle />
              <CelebrationToggle />
            </div>
          </SettingsFold>

          <SettingsFold
            id="rappel"
            title="Rappel quotidien"
            hint={
              reminder.enabled
                ? `Activé, vers ${hourLabel(reminder.hour)}`
                : "Une notification par jour, au plus"
            }
          >
            <ReminderSettings reminder={reminder} vapidKey={vapidPublicKey()} />
          </SettingsFold>

          <SettingsFold id="reglages" title={SETTINGS_MESSAGES.title} hint={SETTINGS_MESSAGES.description}>
            <SettingsForm settings={settings} />
          </SettingsFold>

          <MyData />

          <SettingsFold
            id="informations-legales"
            title="Informations légales"
            hint="Confidentialité, conditions, mentions"
          >
            <LegalSettingsLinks />
          </SettingsFold>
        </section>
      </div>
    </>
  );
}
