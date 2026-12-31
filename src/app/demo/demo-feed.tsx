"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import type { FeedPost, ReactionState } from "@/modules/social/contracts";
import { FeedCard } from "@/modules/social/components/feed-card";

/** Local-only reaction: the demo never calls the server. */
export function DemoFeed({ posts: initialPosts }: { posts: FeedPost[] }) {
  const [posts, setPosts] = useState(initialPosts);

  async function fakeToggle(postId: string): Promise<ActionResult<ReactionState>> {
    const post = posts.find((p) => p.id === postId)!;
    const hasReacted = !post.hasReacted;
    const reactionsCount = post.reactionsCount + (hasReacted ? 1 : -1);
    setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, hasReacted, reactionsCount } : p)));
    return { ok: true, data: { reactionsCount, hasReacted } };
  }

  return (
    <div className="dark space-y-8 rounded-[28px] bg-[#0c1715] p-4 text-[#eef4f2] [color-scheme:dark]">
      {posts.map((post) => (
        <FeedCard key={post.id} post={post} onToggle={fakeToggle} />
      ))}
    </div>
  );
}
