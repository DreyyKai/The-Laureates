"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Lock,
  Search,
  Send,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import type {
  ClassmateProfile,
  DashboardMember,
  SuperlativeCategory,
} from "@/types/dashboard";
import { COHORT_META } from "@/data/classData";

interface YearbookViewProps {
  member?: DashboardMember;
  classmates: ClassmateProfile[];
  superlatives: SuperlativeCategory[];
  votes: Record<string, string>;
  ballotLocked: boolean;
  onAddSignOutNote: (classmateId: string, note: string) => void;
  onSelectVote: (categoryId: string, nomineeId: string) => void;
  onSubmitBallot: () => void;
}

export function YearbookView({
  member,
  classmates,
  superlatives,
  votes,
  ballotLocked,
  onAddSignOutNote,
  onSelectVote,
  onSubmitBallot,
}: YearbookViewProps) {
  const [subTab, setSubTab] = useState<"directory" | "superlatives">("directory");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");

  const drawerDialogRef = useRef<HTMLDialogElement>(null);

  const filteredClassmates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classmates;
    return classmates.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nickname.toLowerCase().includes(q) ||
        c.specialty.toLowerCase().includes(q)
    );
  }, [classmates, searchQuery]);

  const activeProfile = useMemo(
    () => classmates.find((c) => c.id === selectedId) ?? null,
    [classmates, selectedId]
  );

  const openProfileDrawer = (id: string) => {
    setSelectedId(id);
    setNoteInput("");
    drawerDialogRef.current?.showModal();
  };

  const closeProfileDrawer = () => {
    drawerDialogRef.current?.close();
    setSelectedId(null);
  };

  const handlePostSignOutNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile) return;
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    onAddSignOutNote(activeProfile.id, trimmed);
    setNoteInput("");
  };

  const votedCount = Object.keys(votes).length;
  const totalCategories = superlatives.length;

  return (
    <div className="space-y-5">
      {/* Header + Sub-Tab Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Cohort Yearbook
          </h1>
          <p className="text-xs text-[#64748B] tabular-nums">
            {COHORT_META.totalStudents} graduating students • Sign-Out Wall &amp; FYB Ballot
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Yearbook sections"
          className="inline-flex p-1 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "directory"}
            onClick={() => setSubTab("directory")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              subTab === "directory"
                ? "bg-[#1E5768] text-white"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Class Directory</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "superlatives"}
            onClick={() => setSubTab("superlatives")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              subTab === "superlatives"
                ? "bg-[#1E5768] text-white"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <Award className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>FYB Superlatives</span>
          </button>
        </div>
      </div>

      {subTab === "directory" ? (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search
                className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, nickname, or specialty..."
                aria-label="Search class directory"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
              />
            </div>
            <span className="text-xs text-[#64748B] tabular-nums">
              Showing {filteredClassmates.length} of {COHORT_META.totalStudents} graduates
            </span>
          </div>

          {/* 2-col Mobile / 4-col Desktop Directory Grid */}
          {filteredClassmates.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B]">
              No classmates matched &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {filteredClassmates.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => openProfileDrawer(person.id)}
                  className="text-left bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#1E5768] rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-colors cursor-pointer group"
                >
                  <div className="space-y-2.5">
                    <div className="aspect-[4/3] w-full rounded-lg bg-[#DBD3C8]/35 border border-[#CFC6B9] flex flex-col items-center justify-center relative overflow-hidden">
                      <div className="h-12 w-12 rounded-full bg-[#1E5768] text-white text-sm font-semibold flex items-center justify-center overflow-hidden">
                        {member &&
                        person.name.toLowerCase() === member.name.toLowerCase() &&
                        member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={person.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          person.initials
                        )}
                      </div>
                      <span className="mt-1.5 text-[10px] font-medium text-[#64748B]">
                        {person.firmGroup}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#1E5768] truncate">
                        {person.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        &ldquo;{person.nickname}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] flex items-center gap-1.5 min-w-0">
                    <Stethoscope
                      className="h-3 w-3 text-[#1E5768] shrink-0"
                      strokeWidth={1.75}
                    />
                    <span className="text-[11px] font-medium text-[#0F172A] truncate">
                      {person.specialty}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* FYB Superlatives Ballot */
        <div className="space-y-4 max-w-3xl">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Class of &apos;26 Superlatives Ballot
              </h2>
              <p className="text-xs text-[#64748B] tabular-nums">
                {votedCount} of {totalCategories} categories selected • 84/120 classmates voted
              </p>
            </div>

            {ballotLocked ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF4F6] border border-[#BDD3DA] text-xs font-semibold text-[#1E5768]">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Ballot Submitted &amp; Locked</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={votedCount < totalCategories}
                onClick={onSubmitBallot}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Submit Ballot</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {superlatives.map((category) => {
              const selectedNomineeId = votes[category.id];
              return (
                <fieldset
                  key={category.id}
                  disabled={ballotLocked}
                  className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3 disabled:opacity-90"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <legend className="text-sm font-semibold text-[#0F172A]">
                        {category.title}
                      </legend>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {category.prompt}
                      </p>
                    </div>
                    {selectedNomineeId && (
                      <span className="text-[11px] font-medium text-[#1E5768] shrink-0">
                        Selected
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {category.nominees.map((nominee) => {
                      const isSelected = selectedNomineeId === nominee.id;
                      return (
                        <label
                          key={nominee.id}
                          className={`flex items-center justify-between gap-2.5 p-2.5 rounded-lg border transition-colors ${
                            ballotLocked ? "cursor-default" : "cursor-pointer"
                          } ${
                            isSelected
                              ? "bg-[#EDF4F6] border-[#1E5768]"
                              : "bg-[#F8F7F4]/60 border-[#E2E8F0] hover:border-[#CFC6B9]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="radio"
                              name={category.id}
                              value={nominee.id}
                              checked={isSelected}
                              onChange={() =>
                                onSelectVote(category.id, nominee.id)
                              }
                              className="accent-[#1E5768] h-3.5 w-3.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#0F172A] truncate">
                                {nominee.name}
                              </p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                &ldquo;{nominee.nickname}&rdquo; • {nominee.specialty}
                              </p>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </div>
      )}

      {/* Slide-Over Classmate Profile Drawer (Native Top-Layer Dialog) */}
      <dialog
        ref={drawerDialogRef}
        aria-labelledby="profile-drawer-title"
        onClick={(e) => {
          if (e.target === drawerDialogRef.current) closeProfileDrawer();
        }}
        className="m-0 ml-auto h-full max-h-none w-full max-w-md bg-[#FFFFFF] border-l border-[#E2E8F0] p-0 text-[#0F172A]"
      >
        {activeProfile && (
          <div className="flex flex-col h-full">
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8F7F4]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-full bg-[#1E5768] text-white text-sm font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                  {member &&
                  activeProfile.name.toLowerCase() === member.name.toLowerCase() &&
                  member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={activeProfile.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    activeProfile.initials
                  )}
                </div>
                <div className="min-w-0">
                  <h2
                    id="profile-drawer-title"
                    className="text-sm font-semibold text-[#0F172A] truncate"
                  >
                    {activeProfile.name}
                  </h2>
                  <p className="text-xs text-[#64748B] truncate">
                    &ldquo;{activeProfile.nickname}&rdquo; • {activeProfile.specialty}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProfileDrawer}
                aria-label="Close profile drawer"
                className="p-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Bio */}
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Clinical Bio &amp; Interests
                </h3>
                <p className="text-sm leading-relaxed text-[#0F172A]">
                  {activeProfile.bio}
                </p>
              </div>

              {/* First Year vs Final Year Photo Comparison Slot */}
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                  First Year vs. Final Year
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] p-2.5 space-y-2">
                    <div className="aspect-square rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] flex flex-col items-center justify-center p-2 text-center">
                      <span className="text-lg font-semibold text-[#64748B]">
                        {activeProfile.initials}
                      </span>
                      <span className="mt-1 px-1.5 py-0.5 rounded bg-[#FFFFFF] border border-[#E2E8F0] text-[10px] font-medium text-[#64748B]">
                        {activeProfile.firstYearTag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] leading-snug">
                      {activeProfile.firstYearCaption}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#BDD3DA] bg-[#EDF4F6]/60 p-2.5 space-y-2">
                    <div className="aspect-square rounded-md bg-[#DBD3C8]/65 border border-[#CFC6B9] overflow-hidden relative flex flex-col items-center justify-center p-2 text-center">
                      <img
                        src="/Fennec%20Fox%20Doctor%20Portrait%20(1).png"
                        alt="Final year medical attire reference"
                        className="absolute inset-0 h-full w-full object-cover opacity-20"
                      />
                      <span className="relative z-10 text-lg font-semibold text-[#1E5768]">
                        {activeProfile.initials}
                      </span>
                      <span className="relative z-10 mt-1 px-1.5 py-0.5 rounded bg-[#1E5768] text-[10px] font-medium text-white">
                        {activeProfile.finalYearTag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#0F172A] leading-snug">
                      {activeProfile.finalYearCaption}
                    </p>
                  </div>
                </div>
              </div>

              {/* Live Sign-Out Wall */}
              <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Sign-Out Wall
                  </h3>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {activeProfile.signOutWall.length} notes
                  </span>
                </div>

                {activeProfile.signOutWall.length === 0 ? (
                  <p className="text-xs text-[#64748B] bg-[#F8F7F4] border border-[#E2E8F0] rounded-lg p-3">
                    No sign-out tributes yet. Leave the first note below.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activeProfile.signOutWall.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A]">
                            {entry.author}
                          </span>
                          <span className="text-[10px] text-[#64748B]">
                            {entry.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-[#0F172A] leading-relaxed">
                          {entry.note}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Sign-Out Tribute Composer */}
            <form
              onSubmit={handlePostSignOutNote}
              className="p-4 border-t border-[#E2E8F0] bg-[#FFFFFF] flex items-center gap-2"
            >
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={`Write a sign-out note for ${activeProfile.name.split(" ")[0]}...`}
                aria-label="Write a sign-out tribute note"
                className="flex-1 px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
              />
              <button
                type="submit"
                disabled={!noteInput.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-medium cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign</span>
              </button>
            </form>
          </div>
        )}
      </dialog>
    </div>
  );
}
