/** Notification wording (pure). One sentence per kind; the actor's display name comes first. */

import type { NotificationItem, NotificationKind } from "../contracts";

const TEXT: Readonly<Record<NotificationKind, string>> = {
  friend_request: "t'a envoyé une demande d'ami.",
  friend_accepted: "a accepté ta demande d'ami.",
  post_reaction: "a réagi à une de tes séances.",
  post_comment: "a commenté une de tes séances.",
  session_joined: "t'a rejoint en révision.",
  group_invite: "t'a invité·e dans un groupe.",
  buddy_request: "te propose un binôme.",
  buddy_accepted: "a accepté ton binôme.",
  duel_request: "te défie en duel.",
  duel_finished: "a terminé votre duel.",
  group_challenge: "défie un de tes groupes.",
  buddy_cheer: "t'encourage à réviser aujourd'hui.",
};

export function notificationText(n: Pick<NotificationItem, "kind" | "cheer">): string {
  if (n.kind === "buddy_cheer" && n.cheer) return `t'envoie ${n.cheer} pour réviser aujourd'hui.`;
  return TEXT[n.kind];
}

/** Where a notification leads: group invitations to the groups, duels to the duels, the rest to the Social page. */
export function notificationHref(n?: Pick<NotificationItem, "kind">): string {
  if (n?.kind === "group_invite" || n?.kind === "group_challenge") return "/social?onglet=groupes";
  if (n?.kind === "duel_request" || n?.kind === "duel_finished") return "/social/duels";
  return "/social";
}

export function unreadCount(list: readonly Pick<NotificationItem, "read">[]): number {
  return list.filter((n) => !n.read).length;
}
