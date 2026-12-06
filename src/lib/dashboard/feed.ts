"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import type { FeedComment, FeedPost } from "@/types/dashboard";

interface AuthorRow {
  id: string;
  name: string;
  initials: string;
  avatar_path: string | null;
}

interface CommentRow {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: AuthorRow | AuthorRow[] | null;
}

interface ReactionRow {
  post_id: string;
  member_id: string;
  kind: "heart" | "laugh";
}

interface PostRow {
  id: string;
  author_id: string;
  rotation_badge: string;
  content: string;
  created_at: string;
  author: AuthorRow | AuthorRow[] | null;
  post_comments: CommentRow[] | null;
  post_reactions: ReactionRow[] | null;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function fetchFeed(memberId: string): Promise<FeedPost[]> {
  const supabase = getSupabaseBrowserClient();

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
        id,
        author_id,
        rotation_badge,
        content,
        created_at,
        author:members!posts_author_id_fkey ( id, name, initials, avatar_path ),
        post_comments (
          id,
          author_id,
          body,
          created_at,
          author:members!post_comments_author_id_fkey ( id, name, initials, avatar_path )
        ),
        post_reactions ( post_id, member_id, kind )
      `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;

  const rows = (data ?? []) as unknown as PostRow[];

  const avatarPaths = rows.flatMap((row) => {
    const paths: (string | null)[] = [one(row.author)?.avatar_path ?? null];
    for (const comment of row.post_comments ?? []) {
      paths.push(one(comment.author)?.avatar_path ?? null);
    }
    return paths;
  });
  const avatarUrls = await getSignedUrls(avatarPaths);

  return rows.map((row) => {
    const author = one(row.author);
    const reactions = row.post_reactions ?? [];

    const comments: FeedComment[] = (row.post_comments ?? [])
      .map((comment) => {
        const commentAuthor = one(comment.author);
        return {
          id: comment.id,
          authorId: comment.author_id,
          author: commentAuthor?.name ?? "Classmate",
          initials: commentAuthor?.initials ?? "?",
          text: comment.body,
          createdAt: comment.created_at,
        };
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return {
      id: row.id,
      authorId: row.author_id,
      author: author?.name ?? "Classmate",
      initials: author?.initials ?? "?",
      authorAvatarUrl: author?.avatar_path
        ? avatarUrls[author.avatar_path]
        : undefined,
      rotationBadge: row.rotation_badge,
      createdAt: row.created_at,
      content: row.content,
      hearts: reactions.filter((reaction) => reaction.kind === "heart").length,
      heartedByMe: reactions.some(
        (reaction) =>
          reaction.kind === "heart" && reaction.member_id === memberId
      ),
      laughs: reactions.filter((reaction) => reaction.kind === "laugh").length,
      laughedByMe: reactions.some(
        (reaction) =>
          reaction.kind === "laugh" && reaction.member_id === memberId
      ),
      comments,
    };
  });
}

export async function createPost(
  authorId: string,
  rotationBadge: string,
  content: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("posts")
    .insert({
      author_id: authorId,
      rotation_badge: rotationBadge,
      content,
    })
    .select("id")
    .single();

  if (error) throw error;
}

export async function toggleReaction(
  postId: string,
  memberId: string,
  kind: "heart" | "laugh",
  active: boolean
): Promise<void> {
  const supabase = getSupabaseBrowserClient();

  if (active) {
    const { error } = await supabase
      .from("post_reactions")
      .delete()
      .eq("post_id", postId)
      .eq("member_id", memberId)
      .eq("kind", kind);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from("post_reactions").insert({
    post_id: postId,
    member_id: memberId,
    kind,
  });
  if (error) throw error;
}

export async function addComment(
  postId: string,
  authorId: string,
  body: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("post_comments").insert({
    post_id: postId,
    author_id: authorId,
    body,
  });
  if (error) throw error;
}
