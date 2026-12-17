"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  ClearanceItem,
  DashboardMember,
  MerchPreferences,
  TabId,
} from "@/types/dashboard";
import {
  INITIAL_CLEARANCE_ITEMS,
  INITIAL_MERCH_PREFS,
} from "@/data/classData";
import { getImageUrl, removeImage, uploadImage } from "@/lib/storage";
import { setMyAvatar } from "@/lib/dashboard/yearbook";
import { PwaRegistrar } from "./PwaRegistrar";
import { AppShell } from "./AppShell";
import { HubView } from "./HubView";
import { FeedView } from "./FeedView";
import { ClearanceView } from "./ClearanceView";
import { YearbookView } from "./YearbookView";

interface LaureatesDashboardProps {
  member: DashboardMember;
}

export function LaureatesDashboard({ member }: LaureatesDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("hub");
  const [visitedTabs, setVisitedTabs] = useState<Record<TabId, boolean>>({
    hub: true,
    feed: false,
    clearance: false,
    yearbook: false,
  });
  const [pwaStatus, setPwaStatus] = useState({ online: true, swReady: false });
  const [avatarPath, setAvatarPath] = useState<string | undefined>(
    member.avatarPath
  );

  useEffect(() => {
    setAvatarPath(member.avatarPath);
  }, [member.avatarPath]);

  const avatarUrl = getImageUrl(avatarPath);

  const handleTabChange = useCallback((tab: TabId) => {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);

  const handleUploadAvatar = useCallback(
    async (file: File) => {
      const path = await uploadImage(member.id, "profile", file);
      const previous = avatarPath;

      try {
        await setMyAvatar(path);
        setAvatarPath(path);
        router.refresh();
        if (previous && previous !== path) {
          await removeImage(previous);
        }
      } catch (error) {
        await removeImage(path);
        throw error;
      }
    },
    [member.id, avatarPath, router]
  );

  const handleRemoveAvatar = useCallback(async () => {
    const previous = avatarPath;
    await setMyAvatar(null);
    setAvatarPath(undefined);
    router.refresh();
    if (previous) {
      await removeImage(previous);
    }
  }, [avatarPath, router]);

  const activeMember: DashboardMember = {
    ...member,
    avatarPath,
    avatarUrl,
  };

  // Clearance state (still mock-backed in this batch)
  const [clearanceItems, setClearanceItems] = useState<ClearanceItem[]>(
    INITIAL_CLEARANCE_ITEMS
  );
  const [merchPrefs, setMerchPrefs] = useState<MerchPreferences>({
    ...INITIAL_MERCH_PREFS,
    embroideryText: `${member.shortName} • MBBS '25`,
  });

  const handleStatusChange = useCallback(
    (status: { online: boolean; swReady: boolean }) => {
      setPwaStatus(status);
    },
    []
  );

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

  return (
    <>
      <PwaRegistrar onStatusChange={handleStatusChange} />
      <AppShell
        activeTab={activeTab}
        onTabChange={handleTabChange}
        online={pwaStatus.online}
        swReady={pwaStatus.swReady}
        member={activeMember}
        onUploadAvatar={handleUploadAvatar}
        onRemoveAvatar={handleRemoveAvatar}
      >
        <div className={activeTab === "hub" ? "" : "hidden"}>
          <HubView member={activeMember} onNavigateTab={handleTabChange} />
        </div>

        {visitedTabs.feed && (
          <div className={activeTab === "feed" ? "" : "hidden"}>
            <FeedView member={activeMember} />
          </div>
        )}

        {visitedTabs.clearance && (
          <div className={activeTab === "clearance" ? "" : "hidden"}>
            <ClearanceView
              member={activeMember}
              items={clearanceItems}
              merch={merchPrefs}
              onPayAllPending={handlePayAllPending}
              onSaveMerch={setMerchPrefs}
            />
          </div>
        )}

        {visitedTabs.yearbook && (
          <div className={activeTab === "yearbook" ? "" : "hidden"}>
            <YearbookView
              member={activeMember}
              onAvatarUpdated={() => router.refresh()}
            />
          </div>
        )}
      </AppShell>
    </>
  );
}
