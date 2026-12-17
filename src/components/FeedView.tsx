"use client";

import React, { useRef, useState } from "react";
import { CornerDownRight, MessageSquare, Send, X } from "lucide-react";
import type { DashboardMember, FeedComment } from "@/types/dashboard";
import { SPECIALTIES } from "@/data/specialties";
import {
  formatCompactName,
  formatRelativeTime,
  groupCommentReplies,
  normalizeCommentText,
} from "@/lib/format";
import { useFeed } from "@/hooks/useFeed";

interface FeedViewProps {
  member: DashboardMember;
}

export function FeedView({ member }: FeedViewProps) {
  const { posts, loading, posting, error, refresh, addPost, react, comment } =
    useFeed(member);

  const [content, setContent] = useState("");
  const [rotationBadge, setRotationBadge] = useState(SPECIALTIES[0]);
  const [otherRotation, setOtherRotation] = useState("");
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(
    null
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyTargets, setReplyTargets] = useState<
    Record<string, FeedComment | null>
  >({});
  const [submittingCommentPostId, setSubmittingCommentPostId] = useState<
    string | null
  >(null);
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>(
    {}
  );
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const commentSubmittingRef = useRef<Set<string>>(new Set());

  const rotationValue =
    rotationBadge === "Other" ? otherRotation.trim() : rotationBadge;

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || !rotationValue || posting) return;

    const ok = await addPost(rotationValue, trimmed);
    if (ok) setContent("");
  };

  const handleSubmitComment = async (
    postId: string,
    e: React.FormEvent
  ) => {
    e.preventDefault();
    if (
      commentSubmittingRef.current.has(postId) ||
      submittingCommentPostId === postId
    ) {
      return;
    }

    const draft = (commentDrafts[postId] ?? "").trim();
    const normalized = normalizeCommentText(draft);
    if (!normalized) return;

    const replyTarget = replyTargets[postId];
    const parentId = replyTarget?.id ?? null;
    const targetPost = posts.find((post) => post.id === postId);
    const alreadyPosted = targetPost?.comments.some(
      (entry) =>
        entry.authorId === member.id &&
        (entry.parentId ?? null) === parentId &&
        normalizeCommentText(entry.text) === normalized
    );
    if (alreadyPosted) {
      setCommentErrors((prev) => ({
        ...prev,
        [postId]: parentId
          ? "You already posted this reply."
          : "You already posted this comment.",
      }));
      return;
    }

    commentSubmittingRef.current.add(postId);
    setSubmittingCommentPostId(postId);
    setCommentErrors((prev) => {
      if (!prev[postId]) return prev;
      const next = { ...prev };
      delete next[postId];
      return next;
    });

    try {
      const ok = await comment(postId, draft, parentId);
      if (ok) {
        setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
        setReplyTargets((prev) => ({ ...prev, [postId]: null }));
      }
    } finally {
      commentSubmittingRef.current.delete(postId);
      setSubmittingCommentPostId((prev) => (prev === postId ? null : prev));
    }
  };

  const handleStartReply = (postId: string, target: FeedComment) => {
    setReplyTargets((prev) => ({ ...prev, [postId]: target }));
    setCommentErrors((prev) => {
      if (!prev[postId]) return prev;
      const next = { ...prev };
      delete next[postId];
      return next;
    });
    commentInputRefs.current[postId]?.focus();
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
          Ward Chronicles
        </h1>
        <p className="text-xs text-[#64748B]">
          Call room notes, firm dispatches, and post-round updates.
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmitPost}
        className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#DBD3C8]/35 border-b border-[#CFC6B9] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Share a Ward Chronicle
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Visible to every verified member of the cohort.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#CFC6B9] text-[11px] font-medium text-[#1E5768]">
            {member.shortName}
          </span>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-[#1E5768] text-white text-xs font-semibold flex items-center justify-center shrink-0 overflow-hidden">
              {member.avatarUrl ? (
                <img
                  src={member.avatarUrl}
                  alt={member.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                member.initials
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <label
                  htmlFor="feed-rotation"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Posting / Rotation
                </label>
                <select
                  id="feed-rotation"
                  value={rotationBadge}
                  onChange={(e) => setRotationBadge(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                >
                  {SPECIALTIES.map((rotation) => (
                    <option key={rotation} value={rotation}>
                      {rotation}
                    </option>
                  ))}
                  <option value="Other">Other (type your posting)</option>
                </select>

                {rotationBadge === "Other" && (
                  <input
                    type="text"
                    maxLength={80}
                    value={otherRotation}
                    onChange={(e) => setOtherRotation(e.target.value)}
                    placeholder="Type your posting / rotation"
                    aria-label="Your posting or rotation"
                    className="mt-2 w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="feed-content"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Chronicle
                </label>
                <textarea
                  id="feed-content"
                  rows={3}
                  maxLength={5000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share a ward round moment, call update, or exam tip..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768] resize-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {content.length}/5000
            </span>
            <button
              type="submit"
              disabled={!content.trim() || !rotationValue || posting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{posting ? "Posting..." : "Post to Ward Chronicles"}</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="shrink-0 underline underline-offset-2 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-40 rounded-xl bg-[#E2E8F0]/40 animate-pulse"
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8 text-center space-y-1">
          <p className="text-sm font-semibold text-[#0F172A]">
            No chronicles yet
          </p>
          <p className="text-xs text-[#64748B]">
            Be the first to post a ward round moment.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const commentsOpen = openCommentsPostId === post.id;
            return (
              <article
                key={post.id}
                className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-[#DBD3C8]/70 border border-[#CFC6B9] text-[#1E5768] text-xs font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                      {post.authorAvatarUrl ? (
                        <img
                          src={post.authorAvatarUrl}
                          alt={post.author}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        post.initials
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#0F172A] truncate">
                          {post.author}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {formatRelativeTime(post.createdAt)}
                        </span>
                      </div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-[#EDF4F6] border border-[#BDD3DA] text-[11px] font-medium text-[#1E5768]">
                        {post.rotationBadge}
                      </span>
                    </div>
                  </div>
                </div>

                {post.content && (
                  <p className="text-sm leading-relaxed text-[#0F172A]">
                    {post.content}
                  </p>
                )}

                {post.attachment?.type === "image" && post.attachment.url && (
                  <figure className="rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#F8F7F4]">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={post.attachment.url}
                        alt={post.attachment.caption || "Ward round attachment"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </figure>
                )}

                {post.attachment?.type === "clinical-card" && (
                  <div className="rounded-lg border border-[#CFC6B9] bg-[#DBD3C8]/25 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold uppercase tracking-wide text-[#1E5768]">
                        {post.attachment.cardTag}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {post.attachment.cardTitle}
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#0F172A] font-mono">
                      {post.attachment.cardLines?.map((line, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-[#1E5768]">—</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() =>
                      void react(post.id, "heart", post.heartedByMe)
                    }
                    aria-pressed={post.heartedByMe}
                    aria-label={`Love (${post.hearts})`}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      post.heartedByMe
                        ? "bg-[#EDF4F6] border-[#1E5768] text-[#1E5768]"
                        : "bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <span
                      role="img"
                      aria-hidden="true"
                      className="text-sm leading-none"
                    >
                      ❤️
                    </span>
                    <span>{post.hearts}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void react(post.id, "laugh", post.laughedByMe)
                    }
                    aria-pressed={post.laughedByMe}
                    aria-label={`Laugh (${post.laughs})`}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      post.laughedByMe
                        ? "bg-[#DBD3C8]/50 border-[#1E5768] text-[#1E5768]"
                        : "bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <span
                      role="img"
                      aria-hidden="true"
                      className="text-sm leading-none"
                    >
                      😂
                    </span>
                    <span>{post.laughs}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsPostId(commentsOpen ? null : post.id)
                    }
                    aria-expanded={commentsOpen}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-medium text-[#64748B] hover:text-[#0F172A] tabular-nums transition-colors cursor-pointer ml-auto"
                  >
                    <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{post.comments.length}</span>
                  </button>
                </div>

                {commentsOpen && (
                  <div className="pt-2 space-y-2.5 border-t border-[#E2E8F0]/70">
                    {post.comments.length > 0 && (
                      <ul className="space-y-2">
                        {groupCommentReplies(post.comments).map(
                          ({ root, replies }) => (
                            <li key={root.id} className="space-y-1.5">
                              <div className="text-xs bg-[#F8F7F4] rounded-lg px-3 py-2 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    title={root.author}
                                    className="font-semibold text-[#0F172A] truncate"
                                  >
                                    {formatCompactName(root.author)}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStartReply(post.id, root)
                                      }
                                      className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1E5768] hover:underline cursor-pointer"
                                    >
                                      <CornerDownRight
                                        className="h-2.5 w-2.5"
                                        strokeWidth={1.75}
                                      />
                                      <span>Reply</span>
                                    </button>
                                    <span className="text-[10px] text-[#64748B]">
                                      {formatRelativeTime(root.createdAt)}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[#0F172A] leading-relaxed break-words">
                                  {root.text}
                                </p>
                              </div>

                              {replies.length > 0 && (
                                <ul className="ml-3 pl-2.5 border-l-2 border-[#BDD3DA] space-y-1.5">
                                  {replies.map(({ item: reply, replyToAuthor }) => (
                                    <li
                                      key={reply.id}
                                      className="text-xs bg-[#F8F7F4]/80 rounded-lg px-2.5 py-2 space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span
                                          title={reply.author}
                                          className="font-semibold text-[#0F172A] truncate"
                                        >
                                          {formatCompactName(reply.author)}
                                        </span>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleStartReply(post.id, reply)
                                            }
                                            className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1E5768] hover:underline cursor-pointer"
                                          >
                                            <CornerDownRight
                                              className="h-2.5 w-2.5"
                                              strokeWidth={1.75}
                                            />
                                            <span>Reply</span>
                                          </button>
                                          <span className="text-[10px] text-[#64748B]">
                                            {formatRelativeTime(reply.createdAt)}
                                          </span>
                                        </div>
                                      </div>
                                      {replyToAuthor && (
                                        <p className="text-[10px] text-[#1E5768] font-medium">
                                          Replying to{" "}
                                          {formatCompactName(replyToAuthor)}
                                        </p>
                                      )}
                                      <p className="text-[#0F172A] leading-relaxed break-words">
                                        {reply.text}
                                      </p>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          )
                        )}
                      </ul>
                    )}

                    {commentErrors[post.id] && (
                      <div
                        role="alert"
                        className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-700"
                      >
                        {commentErrors[post.id]}
                      </div>
                    )}

                    {replyTargets[post.id] && (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#EDF4F6] border border-[#BDD3DA] text-[11px] text-[#1E5768]">
                        <span className="truncate">
                          Replying to{" "}
                          <strong className="font-semibold">
                            {formatCompactName(replyTargets[post.id]!.author)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setReplyTargets((prev) => ({
                              ...prev,
                              [post.id]: null,
                            }))
                          }
                          aria-label="Cancel reply"
                          className="p-0.5 text-[#1E5768] hover:text-[#0F172A] cursor-pointer shrink-0"
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => handleSubmitComment(post.id, e)}
                      className="flex items-center gap-2"
                    >
                      <input
                        ref={(el) => {
                          commentInputRefs.current[post.id] = el;
                        }}
                        type="text"
                        maxLength={2000}
                        readOnly={submittingCommentPostId === post.id}
                        value={commentDrafts[post.id] ?? ""}
                        onChange={(e) => {
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }));
                          if (commentErrors[post.id]) {
                            setCommentErrors((prev) => {
                              const next = { ...prev };
                              delete next[post.id];
                              return next;
                            });
                          }
                        }}
                        placeholder={
                          replyTargets[post.id]
                            ? `Reply to ${formatCompactName(replyTargets[post.id]!.author)}...`
                            : "Write a reply..."
                        }
                        aria-label={`Reply to ${post.author}`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
                      />
                      <button
                        type="submit"
                        disabled={
                          submittingCommentPostId === post.id ||
                          !(commentDrafts[post.id] ?? "").trim()
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-medium cursor-pointer"
                      >
                        {submittingCommentPostId === post.id
                          ? "Sending..."
                          : "Reply"}
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
