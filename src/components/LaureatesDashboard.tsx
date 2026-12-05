"use client";

import React, { useCallback, useEffect, useState } from "react";
import type {
  ClassmateProfile,
  ClearanceItem,
  DashboardMember,
  FeedPost,
  MerchPreferences,
  TabId,
} from "@/types/dashboard";
import {
  CURRENT_USER,
  INITIAL_CLASSMATES,
  INITIAL_CLEARANCE_ITEMS,
  INITIAL_FEED_POSTS,
  INITIAL_MERCH_PREFS,
  SUPERLATIVE_CATEGORIES,
} from "@/data/classData";
import { PwaRegistrar } from "./PwaRegistrar";
import { AppShell } from "./AppShell";
import { HubView } from "./HubView";
import { FeedView } from "./FeedView";
import { ClearanceView } from "./ClearanceView";
import { YearbookView } from "./YearbookView";

interface LaureatesDashboardProps {
  member?: DashboardMember;
}

export function LaureatesDashboard({
  member = CURRENT_USER,
}: LaureatesDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabId>("hub");
  const [pwaStatus, setPwaStatus] = useState({ online: true, swReady: false });
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(member.avatarUrl);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(`laureates_avatar_${member.id}`);
      if (saved) setAvatarUrl(saved);
    } catch {}
  }, [member.id]);

  const handleUpdateAvatar = useCallback(
    (nextUrl: string | undefined) => {
      setAvatarUrl(nextUrl);
      try {
        const key = `laureates_avatar_${member.id}`;
        if (nextUrl) window.localStorage.setItem(key, nextUrl);
        else window.localStorage.removeItem(key);
      } catch {}
    },
    [member.id]
  );

  const activeMember: DashboardMember = {
    ...member,
    avatarUrl,
  };

  // Feed state
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);

  // Clearance state
  const [clearanceItems, setClearanceItems] = useState<ClearanceItem[]>(
    INITIAL_CLEARANCE_ITEMS
  );
  const [merchPrefs, setMerchPrefs] = useState<MerchPreferences>({
    ...INITIAL_MERCH_PREFS,
    embroideryText: `${member.shortName} • MBBS '26`,
  });

  // Yearbook state
  const [classmates, setClassmates] =
    useState<ClassmateProfile[]>(INITIAL_CLASSMATES);
  const [superlativeVotes, setSuperlativeVotes] = useState<
    Record<string, string>
  >({});
  const [ballotLocked, setBallotLocked] = useState(false);

  const handleStatusChange = useCallback(
    (status: { online: boolean; swReady: boolean }) => {
      setPwaStatus(status);
    },
    []
  );

  // Feed handlers
  const handleAddPost = (newPost: FeedPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handleToggleReaction = (postId: string, kind: "heart" | "laugh") => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        if (kind === "heart") {
          const next = !post.heartedByMe;
          return {
            ...post,
            heartedByMe: next,
            hearts: post.hearts + (next ? 1 : -1),
          };
        }
        const next = !post.laughedByMe;
        return {
          ...post,
          laughedByMe: next,
          laughs: post.laughs + (next ? 1 : -1),
        };
      })
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: [
            ...post.comments,
            {
              id: `c-${Date.now()}`,
              author: member.name,
              initials: member.initials,
              text,
              timestamp: "Just now",
            },
          ],
        };
      })
    );
  };

  // Clearance handlers
  const handlePayAllPending = () => {
    const today = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    setClearanceItems((prev) =>
      prev.map((item, idx) =>
        item.status === "pending"
          ? {
              ...item,
              status: "paid",
              paidDate: today,
              receiptRef: `LR26-CLR-0${idx + 1}42`,
            }
          : item
      )
    );
  };

  // Yearbook handlers
  const handleAddSignOutNote = (classmateId: string, note: string) => {
    setClassmates((prev) =>
      prev.map((person) => {
        if (person.id !== classmateId) return person;
        return {
          ...person,
          signOutWall: [
            {
              id: `sw-${Date.now()}`,
              author: member.name,
              initials: member.initials,
              note,
              timestamp: "Just now",
            },
            ...person.signOutWall,
          ],
        };
      })
    );
  };

  const handleSelectVote = (categoryId: string, nomineeId: string) => {
    if (ballotLocked) return;
    setSuperlativeVotes((prev) => ({
      ...prev,
      [categoryId]: nomineeId,
    }));
  };

  const handleSubmitBallot = () => {
    if (Object.keys(superlativeVotes).length < SUPERLATIVE_CATEGORIES.length) {
      return;
    }
    setBallotLocked(true);
  };

  return (
    <>
      <PwaRegistrar onStatusChange={handleStatusChange} />
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        online={pwaStatus.online}
        swReady={pwaStatus.swReady}
        member={activeMember}
        onUpdateAvatar={handleUpdateAvatar}
      >
        {activeTab === "hub" && (
          <HubView member={activeMember} onNavigateTab={setActiveTab} />
        )}

        {activeTab === "feed" && (
          <FeedView
            member={activeMember}
            posts={posts}
            onAddPost={handleAddPost}
            onToggleReaction={handleToggleReaction}
            onAddComment={handleAddComment}
          />
        )}

        {activeTab === "clearance" && (
          <ClearanceView
            member={activeMember}
            items={clearanceItems}
            merch={merchPrefs}
            onPayAllPending={handlePayAllPending}
            onSaveMerch={setMerchPrefs}
          />
        )}

        {activeTab === "yearbook" && (
          <YearbookView
            member={activeMember}
            classmates={classmates}
            superlatives={SUPERLATIVE_CATEGORIES}
            votes={superlativeVotes}
            ballotLocked={ballotLocked}
            onAddSignOutNote={handleAddSignOutNote}
            onSelectVote={handleSelectVote}
            onSubmitBallot={handleSubmitBallot}
          />
        )}
      </AppShell>
    </>
  );
}
