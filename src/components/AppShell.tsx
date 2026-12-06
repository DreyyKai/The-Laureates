"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Camera,
  MessageSquareText,
  ShieldCheck,
  GraduationCap,
  ExternalLink,
  LogOut,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { DashboardMember, TabId } from "@/types/dashboard";
import { COHORT_META } from "@/data/classData";
import { validateImageFile } from "@/lib/storage";

interface AppShellProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  online: boolean;
  swReady: boolean;
  member: DashboardMember;
  onUploadAvatar: (file: File) => Promise<void>;
  onRemoveAvatar: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: "hub", label: "Hub", shortLabel: "Hub", icon: BookOpen },
  { id: "feed", label: "Ward Chronicles", shortLabel: "Feed", icon: MessageSquareText },
  { id: "clearance", label: "Clearance & Pass", shortLabel: "Clearance", icon: ShieldCheck },
  { id: "yearbook", label: "Yearbook", shortLabel: "Yearbook", icon: GraduationCap },
];

export function AppShell({
  activeTab,
  onTabChange,
  online,
  swReady,
  member,
  onUploadAvatar,
  onRemoveAvatar,
  children,
}: AppShellProps) {
  const router = useRouter();
  const avatarDialogRef = useRef<HTMLDialogElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(
    member.avatarUrl
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const statusLabel = !online
    ? "Offline Cached"
    : swReady
      ? "Offline-Ready"
      : "Synced";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const clearObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearObjectUrl();
  }, []);

  const openAvatarModal = () => {
    clearObjectUrl();
    setSelectedFile(null);
    setPreviewUrl(member.avatarUrl);
    setAvatarError(null);
    avatarDialogRef.current?.showModal();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setAvatarError(validationError);
      return;
    }

    clearObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setSelectedFile(file);
    setPreviewUrl(url);
    setAvatarError(null);
  };

  const handleSaveAvatar = async () => {
    setSavingAvatar(true);
    setAvatarError(null);

    try {
      if (selectedFile) {
        await onUploadAvatar(selectedFile);
      }
      clearObjectUrl();
      avatarDialogRef.current?.close();
    } catch (error) {
      setAvatarError(
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error
            ? String((error as { message: unknown }).message)
            : "Unable to upload that photo."
      );
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setSavingAvatar(true);
    setAvatarError(null);

    try {
      await onRemoveAvatar();
      clearObjectUrl();
      setSelectedFile(null);
      setPreviewUrl(undefined);
      avatarDialogRef.current?.close();
    } catch (error) {
      setAvatarError(
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error
            ? String((error as { message: unknown }).message)
            : "Unable to remove that photo."
      );
    } finally {
      setSavingAvatar(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#0F172A] flex">
      {/* Slim Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-[#FFFFFF] border-r border-[#E2E8F0] z-30">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-[#E2E8F0]">
          <div className="h-9 w-9 rounded-lg bg-[#DBD3C8]/45 border border-[#CFC6B9] flex items-center justify-center p-1 shrink-0">
            <img
              src="/laureates-logo-teal.svg"
              alt="The Laureates crest"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-[#0F172A] truncate">
              {COHORT_META.cohortName}
            </p>
            <p className="text-[11px] font-medium text-[#64748B] truncate tabular-nums">
              {COHORT_META.totalStudents} Graduates • MBBS/BDS
            </p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#EDF4F6] text-[#1E5768] border border-[#BDD3DA]"
                    : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8F7F4] border border-transparent"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-[#1E5768]" : "text-[#64748B]"
                  }`}
                  strokeWidth={1.75}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Medical Mascot Cohort Card */}
        <div className="p-3 border-t border-[#E2E8F0] space-y-2.5">
          <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#DBD3C8]/35 border border-[#CFC6B9]">
            <div className="h-10 w-10 rounded-md overflow-hidden border border-[#CFC6B9] bg-[#DBD3C8] shrink-0">
              <img
                src="/Fennec%20Fox%20Doctor%20Portrait%20(1).png"
                alt="The Laureates medical fox mascot"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F172A] truncate">
                Cohort Mascot
              </p>
              <p className="text-[11px] text-[#64748B] truncate">
                On-call clinical gear
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[#64748B] hover:text-[#1E5768] hover:bg-[#F8F7F4] transition-colors"
          >
            <span>Class Landing Page</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[#64748B] hover:text-red-700 hover:bg-red-50/70 transition-colors cursor-pointer"
          >
            <span>Sign Out</span>
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-60 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 h-14 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden h-7 w-7 rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] flex items-center justify-center p-1 shrink-0">
              <img
                src="/laureates-logo-teal.svg"
                alt="The Laureates crest"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBD3C8]/50 border border-[#CFC6B9] text-xs font-semibold text-[#1E5768] tracking-tight truncate">
              {COHORT_META.badge}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#F8F7F4] border border-[#E2E8F0] text-[11px] font-medium text-[#64748B]"
              title={
                online
                  ? "Service worker caches core views for ward offline access"
                  : "Viewing cached local session"
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  online ? "bg-[#1E5768]" : "bg-amber-500"
                }`}
              />
              <span className="hidden xs:inline sm:inline">{statusLabel}</span>
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-[#0F172A] leading-tight">
                  {member.name}
                </p>
                <p className="text-[11px] text-[#64748B] leading-tight tabular-nums">
                  {member.matricNo}
                </p>
              </div>
              <button
                type="button"
                onClick={openAvatarModal}
                title="Update profile picture"
                aria-label={`Update profile picture for ${member.name}`}
                className="relative h-8 w-8 rounded-full bg-[#1E5768] text-white text-xs font-semibold flex items-center justify-center border border-[#174452] overflow-visible cursor-pointer group"
              >
                {member.avatarUrl ? (
                  <img
                    src={member.avatarUrl}
                    alt={member.name}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <span>{member.initials}</span>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E5768] flex items-center justify-center">
                  <Camera className="h-2 w-2" strokeWidth={2} />
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="md:hidden p-1.5 rounded-md border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-safe-nav md:pb-8">
          {children}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (4 tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] border-t border-[#E2E8F0] px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "text-[#1E5768] bg-[#EDF4F6]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Profile Picture Update Dialog */}
      <dialog
        ref={avatarDialogRef}
        aria-labelledby="avatar-modal-title"
        onClick={(e) => {
          if (e.target === avatarDialogRef.current) avatarDialogRef.current?.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] p-0 text-[#0F172A]"
      >
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2
                id="avatar-modal-title"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Profile Picture
              </h2>
              <p className="text-[11px] text-[#64748B]">
                {member.name} • {member.matricNo}
              </p>
            </div>
            <button
              type="button"
              onClick={() => avatarDialogRef.current?.close()}
              aria-label="Close modal"
              className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 py-2">
            <div className="h-24 w-24 rounded-full bg-[#1E5768] text-white text-xl font-semibold flex items-center justify-center border-2 border-[#DBD3C8] overflow-hidden">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={member.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{member.initials}</span>
              )}
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={savingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8F7F4] hover:bg-[#DBD3C8]/45 border border-[#E2E8F0] text-xs font-medium text-[#0F172A] disabled:opacity-45 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-[#1E5768]" strokeWidth={1.75} />
                <span>Choose Photo</span>
              </button>

              {previewUrl && (
                <button
                  type="button"
                  disabled={savingAvatar}
                  onClick={() => void handleRemoveAvatar()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-45 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {avatarError && (
              <p
                role="alert"
                className="w-full rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[11px] font-medium text-red-800"
              >
                {avatarError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              disabled={savingAvatar}
              onClick={() => avatarDialogRef.current?.close()}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#0F172A] disabled:opacity-45 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingAvatar}
              onClick={() => void handleSaveAvatar()}
              className="px-3.5 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 text-white text-xs font-medium cursor-pointer"
            >
              {savingAvatar ? "Saving..." : "Save Photo"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
