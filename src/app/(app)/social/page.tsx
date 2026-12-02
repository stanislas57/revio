import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Bell, BookOpen, Medal, Swords, UserPlus, UserRound, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { NotImplemented } from "@/components/states/not-implemented";
import { Button } from "@/components/ui/button";
import { FIXTURE_PROFILE_FRIEND } from "@/modules/social/fixtures-profiles";
import { getMyProfile } from "@/modules/profile/server/queries";
import { BlockedList } from "@/modules/social/components/blocked-list";
import { AutoRefresh } from "@/modules/social/components/auto-refresh";
import { FeedCard } from "@/modules/social/components/feed-card";
import { FriendList } from "@/modules/social/components/friend-list";
import { FriendRequests } from "@/modules/social/components/friend-requests";
import { FriendSearch } from "@/modules/social/components/friend-search";
import { FriendsStudying } from "@/modules/social/components/friends-studying";
import { GroupCard } from "@/modules/social/components/group-card";
import { GroupsPanel } from "@/modules/social/components/groups-panel";
import { listMyGroups } from "@/modules/social/server/groups";
import { BuddyCard } from "@/modules/social/components/buddy-card";
import { getBuddyState } from "@/modules/social/server/buddy";
import { DuelCard } from "@/modules/social/components/duel-card";
import { RematchButton } from "@/modules/social/components/duel-controls";
import { duelPhase, featuredDuel } from "@/modules/social/domain/duels";
import { listDuels } from "@/modules/social/server/duels";
import { LeagueCard } from "@/modules/social/components/league-card";
import { getLeague } from "@/modules/social/server/league";
import { SectionLinks } from "@/modules/social/components/section-links";
import { SocialSection } from "@/modules/social/components/social-section";
import { ShareInvite } from "@/modules/social/components/share-invite";
import { SocialSearch, SocialTabs, type SocialTab } from "@/modules/social/components/social-header";
import { searchUsers } from "@/modules/social/server/actions";
import { countUnreadNotifications } from "@/modules/social/server/notifications";
import {
  getFeed,
  getLiveFriends,
  listBlockedUsers,
  listFriendRequests,
  listFriends,
} from "@/modules/social/server/queries";

export const metadata: Metadata = { title: "Social" };

/** The feed shows this many sessions, the others are one tap away (less to take in at once). */
const FEED_VISIBLE = 3;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function SocialPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const tab: SocialTab =
    first(raw.onglet) === "classe" ? "classe" : first(raw.onglet) === "groupes" ? "groupes" : "amis";
  const q = (first(raw.q) ?? "").trim().slice(0, 24);

  const [profile, feed, live, friends, requests, unread, league, blocked, groups, buddy, duels] =
    await Promise.all([
      getMyProfile(),
      getFeed(),
      getLiveFriends(),
      listFriends(),
      listFriendRequests(),
      countUnreadNotifications(),
      // The league card is a bonus: if it cannot be read, the rest of the page still opens.
      getLeague().catch(() => null),
      listBlockedUsers(),
      listMyGroups(),
      getBuddyState(),
      listDuels(),
    ]);
  const duel = featuredDuel(duels);
  const myGroups = groups.filter((g) => g.status === "member");
  const groupInvites = groups.length - myGroups.length;
  const search = q.length >= 3 ? await searchUsers(q) : null;
  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");
  const eyebrow = [
    live.length > 0 ? `${live.length} ami${live.length > 1 ? "s" : ""} en ligne` : "Aucun ami en ligne",
    unread > 0 ? `${unread} nouveauté${unread > 1 ? "s" : ""}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <AutoRefresh seconds={30} />
      <PageHeader
        title="Social"
        description={eyebrow}
        actions={
          <>
            <SocialTabs current={tab} />
            <SocialSearch defaultValue={q} />
          </>
        }
      />
      {tab === "groupes" ? (
        <GroupsPanel groups={groups} friends={friends.map((f) => f.user)} />
      ) : tab === "classe" ? (
        <div className="mx-auto max-w-xl space-y-4">
          <NotImplemented
            feature="Ma classe : retrouver ses camarades et leur classement commun. Rien n'est enregistré pour l'instant."
            owner="Charles"
          />
          <p className="text-center text-sm text-revio-text-readable">
            En attendant, tes amis, leurs séances et le classement de la semaine sont dans{" "}
            <Link href="/social" className="font-semibold text-brand-text underline underline-offset-4">
              Amis
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {profile.username && <ShareInvite username={profile.username} />}
          <FriendsStudying friends={live} />

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="min-w-0 space-y-8">
              <SocialSection titleId="feed-title" title="Fil d'activité" icon={Activity} tone="outline" n={0}>
                {feed.posts.length > 0 ? (
                  <div className="space-y-4">
                    {feed.posts.slice(0, FEED_VISIBLE).map((post) => (
                      <FeedCard key={post.id} post={post} />
                    ))}
                    {feed.posts.length > FEED_VISIBLE && (
                      <details className="space-y-4">
                        <summary className="flex min-h-11 cursor-pointer items-center justify-center rounded-full border-2 border-dashed border-primary px-4 text-sm font-semibold text-brand-text">
                          {feed.posts.length - FEED_VISIBLE === 1
                            ? "Voir 1 autre séance"
                            : `Voir les ${feed.posts.length - FEED_VISIBLE} autres séances`}
                        </summary>
                        <div className="space-y-4 pt-4">
                          {feed.posts.slice(FEED_VISIBLE).map((post) => (
                            <FeedCard key={post.id} post={post} />
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    icon={Users}
                    title={friends.length === 0 ? "Pas encore d'amis" : "Aucune activité récente"}
                    description={
                      friends.length === 0
                        ? "Ajoute des amis ci-dessous. Le fil ne montre que les séances qu'ils choisissent de partager. Jamais leurs notes."
                        : "Termine une séance Focus : elle apparaîtra ici, ainsi que celles de tes amis."
                    }
                  >
                    {friends.length === 0 ? (
                      <Button asChild className="min-h-11">
                        <Link href="#ajouter-ami">Ajoute ton premier ami</Link>
                      </Button>
                    ) : (
                      <Button asChild className="min-h-11">
                        <Link href="/focus">Lance une séance</Link>
                      </Button>
                    )}
                  </EmptyState>
                )}
              </SocialSection>

              {duel && (
                <DuelCard duel={duel} me={profile}>
                  {duelPhase(duel) === "to_play" ? (
                    <Button asChild className="min-h-11 self-start bg-revio-deep px-5 text-white">
                      <Link href={`/social/duels/${duel.id}`}>Jouer</Link>
                    </Button>
                  ) : (
                    <RematchButton opponentId={duel.other.id} sheetId={duel.sheetId} />
                  )}
                </DuelCard>
              )}

              {incoming.length > 0 && (
                <SocialSection
                  titleId="received-title"
                  title={`Demandes reçues (${incoming.length})`}
                  icon={Bell}
                  tone="blush"
                  n={1}
                >
                  <FriendRequests requests={incoming} />
                </SocialSection>
              )}

              <SocialSection
                titleId="friends-title"
                title={`Mes amis (${friends.length})`}
                icon={Users}
                tone="lilac"
                n={2}
              >
                {friends.length > 0 ? (
                  <FriendList friends={friends} />
                ) : (
                  <p className="text-sm text-revio-text-readable">Aucun ami pour l&apos;instant.</p>
                )}
                <BlockedList people={blocked} />
              </SocialSection>

              <SocialSection
                id="ajouter-ami"
                titleId="add-title"
                title="Ajouter un ami"
                icon={UserPlus}
                tone="soft"
                n={3}
              >
                <FriendSearch
                  key={q}
                  initialQuery={q}
                  initialResults={search?.ok ? search.data : null}
                  initialError={search && !search.ok ? search.error.message : null}
                />
                {outgoing.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h3 className="text-sm font-bold text-revio-text-readable">Demandes envoyées</h3>
                    <FriendRequests requests={outgoing} />
                  </div>
                )}
              </SocialSection>
            </div>

            <div className="min-w-0 space-y-5 lg:sticky lg:top-6">
              {league && <LeagueCard league={league} />}
              <SectionLinks
                single
                label="Notifications, classement et exemple de profil"
                links={[
                  {
                    href: "/social/notifications",
                    title: "Notifications",
                    description:
                      unread > 0
                        ? `${unread} non lue${unread > 1 ? "s" : ""}`
                        : "Demandes d'ami, réactions et commentaires.",
                    icon: Bell,
                  },
                  {
                    href: "/social/duels",
                    title: "Duels",
                    description: "5 questions d'une fiche, contre un ami.",
                    icon: Swords,
                  },
                  {
                    href: "/social/classement",
                    title: "Classement",
                    description: "Tes XP de la semaine, comparés à ceux de tes amis.",
                    icon: Medal,
                  },
                ]}
              />
              <details id="plus" className="group space-y-5">
                <summary className="flex min-h-11 cursor-pointer items-center justify-center rounded-full border-2 border-dashed border-primary px-4 text-sm font-semibold text-brand-text">
                  Plus : groupes, binôme, fiches
                </summary>
                <div className="space-y-5 pt-5">
                  {myGroups[0] && <GroupCard group={myGroups[0]} />}
                  <Link
                    href="/social?onglet=groupes"
                    className="flex min-h-11 items-center justify-center rounded-full border bg-card px-4 text-sm font-semibold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {groupInvites > 0
                      ? `Invitations à un groupe (${groupInvites})`
                      : myGroups.length > 0
                        ? "Voir mes groupes"
                        : "Créer un groupe"}
                  </Link>
                  <BuddyCard
                    state={buddy}
                    friends={friends.map((f) => f.user)}
                    studyingIds={live.map((f) => f.user.id)}
                  />
                  <SectionLinks
                    single
                    label="Fiches et exemple de profil"
                    links={[
                      {
                        href: "/social/fiches",
                        title: "Fiches",
                        description: "Écrire une fiche et réviser celles de tes amis.",
                        icon: BookOpen,
                      },
                      {
                        // Real friends cannot be linked yet: getSocialProfile does not exist (S-09), so only the sample ids resolve.
                        href: `/social/amis/${FIXTURE_PROFILE_FRIEND.id}`,
                        title: "Exemple de profil d'ami",
                        description: "Ce qu'un ami voit de toi : niveau, série, séances partagées.",
                        icon: UserRound,
                        mock: true,
                      },
                    ]}
                  />
                </div>
              </details>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
