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
};

export function notificationText(n: Pick<NotificationItem, "kind">): string {
  return TEXT[n.kind];
}

/** Where a notification leads: a group invitation to the groups, everything else to the Social page. */
export function notificationHref(n?: Pick<NotificationItem, "kind">): string {
  return n?.kind === "group_invite" ? "/social?onglet=groupes" : "/social";
}

export function unreadCount(list: readonly Pick<NotificationItem, "read">[]): number {
  return list.filter((n) => !n.read).length;
}
