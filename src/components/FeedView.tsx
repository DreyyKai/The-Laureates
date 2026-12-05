"use client";

import React, { useState } from "react";
import {
  Heart,
  Laugh,
  MessageSquare,
  Send,
} from "lucide-react";
import type { DashboardMember, FeedPost } from "@/types/dashboard";

interface FeedViewProps {
  member: DashboardMember;
  posts: FeedPost[];
  onAddPost: (post: FeedPost) => void;
  onToggleReaction: (postId: string, kind: "heart" | "laugh") => void;
  onAddComment: (postId: string, text: string) => void;
}

const POSTING_ROTATIONS = [
  "Internal Medicine Posting",
  "General Surgery Unit II",
  "Obstetrics & Gynecology",
  "Pediatrics Emergency (CHER)",
  "Community Med Fieldwork",
];

export function FeedView({
  member,
  posts,
  onAddPost,
  onToggleReaction,
  onAddComment,
}: FeedViewProps) {
  const [content, setContent] = useState("");
  const [rotationBadge, setRotationBadge] = useState(POSTING_ROTATIONS[0]);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(
    null
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      author: member.name,
      initials: member.initials,
      rotationBadge,
      timestamp: "Just now",
      content: trimmed,
      hearts: 0,
      heartedByMe: false,
      laughs: 0,
      laughedByMe: false,
      comments: [],
    };

    onAddPost(newPost);
    setContent("");
  };

  const handleSubmitComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = (commentDrafts[postId] ?? "").trim();
    if (!draft) return;
    onAddComment(postId, draft);
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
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

      {/* Composer Box */}
      <form
        onSubmit={handleSubmitPost}
        className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3"
      >
        <div className="flex items-start gap-3">
          <div className="h-8 w-8 rounded-full bg-[#1E5768] text-white text-xs font-semibold flex items-center justify-center shrink-0 overflow-hidden">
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
          <div className="flex-1 min-w-0 space-y-2">
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share a ward round moment, call update, or exam tip..."
              aria-label="Compose a ward chronicle"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768] resize-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={rotationBadge}
              onChange={(e) => setRotationBadge(e.target.value)}
              aria-label="Select posting rotation"
              className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
            >
              {POSTING_ROTATIONS.map((rot) => (
                <option key={rot} value={rot}>
                  {rot}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={!content.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Post</span>
          </button>
        </div>
      </form>

      {/* Chronological Feed List */}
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
                    {post.author === member.name && member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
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
                        {post.timestamp}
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

              {/* Optional Attachment Frame */}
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
                    {post.attachment.cardLines?.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#1E5768]">—</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Minimal Reaction Counters */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => onToggleReaction(post.id, "heart")}
                  aria-pressed={post.heartedByMe}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    post.heartedByMe
                      ? "bg-[#EDF4F6] border-[#1E5768] text-[#1E5768]"
                      : "bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      post.heartedByMe ? "fill-[#1E5768]" : ""
                    }`}
                    strokeWidth={1.75}
                  />
                  <span>{post.hearts}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleReaction(post.id, "laugh")}
                  aria-pressed={post.laughedByMe}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    post.laughedByMe
                      ? "bg-[#DBD3C8]/50 border-[#1E5768] text-[#1E5768]"
                      : "bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <Laugh className="h-3.5 w-3.5" strokeWidth={1.75} />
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

              {/* Inline Comment Thread */}
              {commentsOpen && (
                <div className="pt-2 space-y-2.5 border-t border-[#E2E8F0]/70">
                  {post.comments.length > 0 && (
                    <ul className="space-y-2">
                      {post.comments.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-start gap-2 text-xs bg-[#F8F7F4] rounded-lg px-3 py-2"
                        >
                          <span className="font-semibold text-[#0F172A] shrink-0">
                            {c.author}:
                          </span>
                          <span className="text-[#0F172A] flex-1">{c.text}</span>
                          <span className="text-[10px] text-[#64748B] shrink-0">
                            {c.timestamp}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => handleSubmitComment(post.id, e)}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="Write a reply..."
                      aria-label={`Reply to ${post.author}`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] text-white text-xs font-medium cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
