"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import { formatDisplayName, normalizeCommentText } from "@/lib/format";
import type { FeedComment, FeedPost } from "@/types/dashboard";

interface AuthorRow {
  id: string;
  name: string;
  initials: string;
  avatar_path: string | null;
}

interface CommentRow {
  id: string;
  parent_id?: string | null;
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

function isMissingParentColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    Boolean(error.message?.includes("parent_id"))
  );
}

const POST_SELECT_WITH_REPLIES = `
  id,
  author_id,
  rotation_badge,
  content,
  created_at,
  author:members!posts_author_id_fkey ( id, name, initials, avatar_path ),
  post_comments (
    id,
    parent_id,
    author_id,
    body,
    created_at,
    author:members!post_comments_author_id_fkey ( id, name, initials, avatar_path )
  ),
  post_reactions ( post_id, member_id, kind )
`;

const POST_SELECT_LEGACY = `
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
`;

export async function fetchFeed(memberId: string): Promise<FeedPost[]> {
  const supabase = getSupabaseBrowserClient();

  let rows: PostRow[] = [];
  const primary = await supabase
    .from("posts")
    .select(POST_SELECT_WITH_REPLIES)
    .order("created_at", { ascending: false })
    .limit(100);

  if (isMissingParentColumnError(primary.error)) {
    const legacy = await supabase
      .from("posts")
      .select(POST_SELECT_LEGACY)
      .order("created_at", { ascending: false })
      .limit(100);
    if (legacy.error) throw legacy.error;
    rows = (legacy.data ?? []) as unknown as PostRow[];
  } else {
    if (primary.error) throw primary.error;
    rows = (primary.data ?? []) as unknown as PostRow[];
  }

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
          parentId: comment.parent_id ?? null,
          authorId: comment.author_id,
          author: formatDisplayName(commentAuthor?.name ?? "Classmate"),
          initials: commentAuthor?.initials ?? "?",
          text: comment.body,
          createdAt: comment.created_at,
        };
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return {
      id: row.id,
      authorId: row.author_id,
      author: formatDisplayName(author?.name ?? "Classmate"),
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
  body: string,
  parentId?: string | null
): Promise<void> {
  const trimmed = body.trim();
  const normalized = normalizeCommentText(trimmed);
  if (!normalized) {
    throw new Error("Please write a short reply before sending.");
  }

  const supabase = getSupabaseBrowserClient();
  let existingQuery = supabase
    .from("post_comments")
    .select("id, body")
    .eq("post_id", postId)
    .eq("author_id", authorId);

  if (parentId) {
    existingQuery = existingQuery.eq("parent_id", parentId);
  } else {
    existingQuery = existingQuery.is("parent_id", null);
  }

  let { data: existingComments, error: checkError } = await existingQuery;
  if (!parentId && isMissingParentColumnError(checkError)) {
    ({ data: existingComments, error: checkError } = await supabase
      .from("post_comments")
      .select("id, body")
      .eq("post_id", postId)
      .eq("author_id", authorId));
  }

  if (checkError) throw checkError;

  const alreadySent = (existingComments ?? []).some(
    (entry) => normalizeCommentText(entry.body) === normalized
  );
  if (alreadySent) {
    throw new Error(
      parentId
        ? "You already posted this reply."
        : "You already posted this comment."
    );
  }

  const { error } = parentId
    ? await supabase.from("post_comments").insert({
        post_id: postId,
        author_id: authorId,
        body: trimmed,
        parent_id: parentId,
      })
    : await supabase.from("post_comments").insert({
        post_id: postId,
        author_id: authorId,
        body: trimmed,
      });
  if (error) {
    if (parentId && isMissingParentColumnError(error)) {
      throw new Error(
        "Comment replies require running the latest SQL migration in Supabase."
      );
    }
    throw error;
  }
}
