"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addComment,
  createPost,
  fetchFeed,
  toggleReaction,
} from "@/lib/dashboard/feed";
import type { DashboardMember, FeedPost } from "@/types/dashboard";

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export function useFeed(member: DashboardMember) {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchFeed(member.id);
      setPosts(next);
      setError(null);
    } catch (error) {
      setError(errorMessage(error, "Unable to load Ward Chronicles."));
    } finally {
      setLoading(false);
    }
  }, [member.id]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const addPost = useCallback(
    async (rotationBadge: string, content: string): Promise<boolean> => {
      setPosting(true);
      setError(null);
      try {
        await createPost(member.id, rotationBadge, content);
        await refresh();
        return true;
      } catch (error) {
        setError(errorMessage(error, "Unable to publish your chronicle."));
        return false;
      } finally {
        setPosting(false);
      }
    },
    [member.id, refresh]
  );

  const react = useCallback(
    async (postId: string, kind: "heart" | "laugh", active: boolean) => {
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          if (kind === "heart") {
            return {
              ...post,
              heartedByMe: !active,
              hearts: post.hearts + (active ? -1 : 1),
            };
          }
          return {
            ...post,
            laughedByMe: !active,
            laughs: post.laughs + (active ? -1 : 1),
          };
        })
      );

      try {
        await toggleReaction(postId, member.id, kind, active);
      } catch (error) {
        setError(errorMessage(error, "Unable to update your reaction."));
        await refresh();
      }
    },
    [member.id, refresh]
  );

  const comment = useCallback(
    async (
      postId: string,
      text: string,
      parentId?: string | null
    ): Promise<boolean> => {
      setError(null);
      try {
        await addComment(postId, member.id, text, parentId);
        await refresh();
        return true;
      } catch (error) {
        setError(errorMessage(error, "Unable to add your reply."));
        return false;
      }
    },
    [member.id, refresh]
  );

  return {
    posts,
    loading,
    posting,
    error,
    refresh,
    addPost,
    react,
    comment,
  };
}
