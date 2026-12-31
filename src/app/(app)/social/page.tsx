import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Bell, BookOpen, Medal, Swords, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { getMyProfile } from "@/modules/profile/server/queries";
import { BlockedList } from "@/modules/social/components/blocked-list";
import { AutoRefresh } from "@/modules/social/components/auto-refresh";
import { FeedCard } from "@/modules/social/components/feed-card";
import { FeedStories } from "@/modules/social/components/feed-stories";
import { FriendList } from "@/modules/social/components/friend-list";
import { FriendRequests } from "@/modules/social/components/friend-requests";
import { FriendSearch } from "@/modules/social/components/friend-search";
import { FriendsStudying } from "@/modules/social/components/friends-studying";
import { GroupCard } from "@/modules/social/components/group-card";
import { GroupsPanel } from "@/modules/social/components/groups-panel";
import { listChallengeInvitations, listMyGroups } from "@/modules/social/server/groups";
import { BuddyPill } from "@/modules/social/components/buddy-pill";
import { getBuddyState } from "@/modules/social/server/buddy";
import { DuelCard } from "@/modules/social/components/duel-card";
import { RematchButton } from "@/modules/social/components/duel-controls";
import { duelPhase, featuredDuel } from "@/modules/social/domain/duels";
import { listDuels } from "@/modules/social/server/duels";
import { LeagueCard } from "@/modules/social/components/league-card";
import { getLeague } from "@/modules/social/server/league";
import { TimeRankingCard } from "@/modules/social/components/time-ranking-card";
import { getWeeklyTimeRanking } from "@/modules/social/server/leaderboard";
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

/** Logs why a bonus part of the page failed (visible in the server logs) and returns a fallback. */
function reportAndReturn<T>(part: string, fallback: T) {
  return (error: unknown): T => {
    console.error(`[social] ${part} could not be loaded:`, error instanceof Error ? error.message : error);
    return fallback;
  };
}

function GroupsUnavailable() {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl space-y-2 [border-radius:30px_24px_32px_26px] border-[1.5px] border-revio-lilac-line bg-card p-6 text-center"
    >
      <p className="font-heading text-lg font-bold">Les groupes ne se chargent pas pour l&apos;instant</p>
      <p className="text-sm text-revio-text-readable">
        Le reste de Social fonctionne. Réessaie dans un moment ; si ça dure, préviens l&apos;équipe Revio.
      </p>
      <Link
        href="/social"
        className="inline-flex min-h-11 items-center font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Revenir à mes amis
      </Link>
    </div>
  );
}

export default async function SocialPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const tab: SocialTab = first(raw.onglet) === "groupes" ? "groupes" : "amis";
  const q = (first(raw.q) ?? "").trim().slice(0, 24);

  const [
    profile,
    feed,
    live,
    friends,
    requests,
    unread,
    league,
    blocked,
    loadedGroups,
    buddy,
    duels,
    challenges,
    timeRanking,
  ] = await Promise.all([
    getMyProfile(),
    getFeed(),
    getLiveFriends(),
    listFriends(),
    listFriendRequests(),
    countUnreadNotifications(),
    // The league card is a bonus: if it cannot be read, the rest of the page still opens.
    getLeague().catch(() => null),
    listBlockedUsers(),
    // Groups too: if they cannot be read (e.g. a migration not yet applied), the page opens without them.
    listMyGroups().catch(reportAndReturn("groups", null)),
    getBuddyState(),
    listDuels(),
    listChallengeInvitations().catch(reportAndReturn("group challenges", [])),
    // « Classement de la semaine » au temps (D-129): a bonus too.
    getWeeklyTimeRanking().catch(reportAndReturn("time ranking", null)),
  ]);
  const groupsFailed = loadedGroups === null;
  const groups = loadedGroups ?? [];
  const duel = featuredDuel(duels);
  const myGroups = groups.filter((g) => g.status === "member");
  const groupInvites = groups.length - myGroups.length;
  const search = q.length >= 3 ? await searchUsers(q) : null;
  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");
  // No friend yet (and no group): one welcome instead of five empty sections (passe de finition, D-135).
  const welcome = friends.length === 0 && groups.length === 0 && tab === "amis";
  const eyebrow = [
    // Nothing to say when nobody is online (D-139): the icons at the top appear as soon as a friend revises.
    live.length > 0 ? `${live.length} ami${live.length > 1 ? "s" : ""} en ligne` : null,
    unread > 0 ? `${unread} nouveauté${unread > 1 ? "s" : ""}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <AutoRefresh seconds={30} />
      <PageHeader
        title="Mes amis"
        description={welcome || eyebrow === "" ? undefined : eyebrow}
        actions={
          welcome ? undefined : (
            <>
              <SocialTabs current={tab} />
              {/* The notifications, as a bell next to the tabs (D-139). */}
              <Link
                href="/social/notifications"
                aria-label={
                  unread > 0 ? `Notifications · ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"
                }
                className="relative grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-revio-lilac-line bg-card outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                <Bell aria-hidden className="size-5" />
                {unread > 0 && (
                  <span
                    aria-hidden
                    className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-[#e8664a] px-1 font-heading text-[11px] font-black text-white"
                  >
                    {unread}
                  </span>
                )}
              </Link>
              <BuddyPill
                state={buddy}
                friends={friends.map((f) => f.user)}
                live={live.map((f) => ({
                  userId: f.user.id,
                  sessionId: f.sessionId,
                  canJoin: f.canJoin === true,
                }))}
                openInitially={first(raw.binome) === "1"}
              />
              <SocialSearch defaultValue={q} />
            </>
          )
        }
      />
      {welcome ? (
        <div className="mx-auto max-w-xl space-y-5">
          <section
            aria-labelledby="welcome-title"
            className="space-y-3 rounded-[32px] bg-[image:var(--revio-card-buddy)] p-6 text-center text-white shadow-[0_20px_40px_-20px_rgba(13,97,80,0.8)]"
          >
            <p aria-hidden className="text-3xl tracking-[0.3em]">
              🌱 · · · 🌱
            </p>
            <h2 id="welcome-title" className="font-heading text-2xl font-extrabold">
              Révise avec un ami
            </h2>
            <p className="text-[#d9f0e9]">
              Chaque jour où vous révisez tous les deux 10 min, votre série commune grandit. Il voit ton
              temps, jamais tes notes.
            </p>
            {profile.username ? (
              <div className="flex justify-center [&_button]:bg-revio-lime [&_button]:text-revio-midnight [&>div]:items-center">
                <ShareInvite username={profile.username} />
              </div>
            ) : (
              <Link
                href="/profil#reglages"
                className="font-bold text-revio-lime underline underline-offset-4"
              >
                Choisis ton pseudo pour inviter un ami
              </Link>
            )}
          </section>

          <section
            id="ajouter-ami"
            aria-labelledby="add-title"
            className="scroll-mt-20 space-y-3 rounded-3xl border-[1.5px] border-revio-lilac-line bg-card p-4"
          >
            <h2 id="add-title" className="font-heading text-lg font-bold">
              Il a déjà Revio ?<span className="sr-only"> Ajouter un ami</span>
            </h2>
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
            <BlockedList people={blocked} />
          </section>

          {incoming.length > 0 && (
            <SocialSection
              titleId="received-title"
              title={`Demandes reçues (${incoming.length})`}
              icon={Bell}
              tone="pink"
              n={1}
            >
              <FriendRequests requests={incoming} />
            </SocialSection>
          )}

          <SocialSection titleId="feed-title" title="Fil d'activité" icon={Activity} tone="sky" n={0}>
            <p className="text-sm text-revio-text-readable">
              Les séances que tes amis partagent apparaîtront ici. Jamais leurs notes.
            </p>
          </SocialSection>

          {/* Friend requests and replies still reach the welcome: the notifications stay one tap away. */}
          <Link
            href="/social/notifications"
            className="flex min-h-14 items-center gap-3 rounded-3xl border-[1.5px] border-revio-lilac-line bg-card px-4 py-2 outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          >
            <span aria-hidden className="text-xl">
              🔔
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-heading text-[15px] font-bold">
                Notifications{unread > 0 ? ` · ${unread} non lue${unread > 1 ? "s" : ""}` : ""}
              </strong>
              <span className="block text-sm text-revio-text-readable">
                Les demandes d&apos;ami arrivent ici. Classement, défis et groupes s&apos;ouvrent dès ton
                premier ami.
              </span>
            </span>
          </Link>
        </div>
      ) : tab === "groupes" ? (
        groupsFailed ? (
          <GroupsUnavailable />
        ) : (
          <GroupsPanel
            groups={groups}
            friends={friends.map((f) => f.user)}
            challengeInvitations={challenges}
          />
        )
      ) : (
        <div className="space-y-8">
          {/* D-135: who revises right now, as small icons, at the very top; then the feed. The duo is a pill next to the tabs (D-146). */}
          <FriendsStudying friends={live} />
          {/* On a computer: the feed on the left, the ranking, the friends and « Plus » beside it (one column on a phone). */}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="min-w-0">
              <SocialSection titleId="feed-title" title="Fil d'activité" icon={Activity} tone="sky" n={0}>
                {friends.length > 0 && (
                  <FeedStories
                    friends={friends.map((f) => f.user)}
                    liveIds={new Set(live.map((f) => f.user.id))}
                  />
                )}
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
            </div>
            <div className="min-w-0 space-y-8">
              <div className="space-y-8">
                {timeRanking && <TimeRankingCard ranking={timeRanking} />}

                {incoming.length > 0 && (
                  <SocialSection
                    titleId="received-title"
                    title={`Demandes reçues (${incoming.length})`}
                    icon={Bell}
                    tone="pink"
                    n={1}
                  >
                    <FriendRequests requests={incoming} />
                  </SocialSection>
                )}

                <SocialSection
                  titleId="friends-title"
                  title={`Mes amis (${friends.length})`}
                  icon={Users}
                  tone="violet"
                  n={2}
                >
                  {friends.length > 0 ? (
                    <FriendList friends={friends} />
                  ) : (
                    <p className="text-sm text-revio-text-readable">Aucun ami pour l&apos;instant.</p>
                  )}
                  {/* Adding and inviting a friend live in the same card as the friends (D-139). */}
                  <section
                    id="ajouter-ami"
                    aria-labelledby="add-title"
                    className="scroll-mt-20 space-y-3 border-t border-revio-lilac-line pt-4"
                  >
                    <h3 id="add-title" className="flex items-center gap-2 font-heading text-base font-bold">
                      <UserPlus aria-hidden className="size-4" />
                      Ajouter un ami
                    </h3>
                    <FriendSearch
                      key={q}
                      initialQuery={q}
                      initialResults={search?.ok ? search.data : null}
                      initialError={search && !search.ok ? search.error.message : null}
                    />
                    {outgoing.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <h4 className="text-sm font-bold text-revio-text-readable">Demandes envoyées</h4>
                        <FriendRequests requests={outgoing} />
                      </div>
                    )}
                    {profile.username && <ShareInvite username={profile.username} />}
                  </section>
                  <BlockedList people={blocked} />
                </SocialSection>
              </div>

              <div className="space-y-5">
                <details id="plus" className="group space-y-5">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center rounded-full bg-[linear-gradient(100deg,#137c58,#137c58)] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-14px_rgba(19,124,88,0.9)] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                    Plus : classement, duels, groupes, fiches
                  </summary>
                  <div className="space-y-5 pt-5">
                    {league && <LeagueCard league={league} />}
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
                    <SectionLinks
                      single
                      label="Classement, duels et fiches"
                      links={[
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
                        {
                          href: "/social/fiches",
                          title: "Fiches",
                          description: "Écrire une fiche et réviser celles de tes amis.",
                          icon: BookOpen,
                        },
                      ]}
                    />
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
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
