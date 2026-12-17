"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  CircleDashed,
  CornerDownRight,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  Stethoscope,
  Trash2,
  Unlock,
  Users,
  Vote,
  X,
} from "lucide-react";
import type {
  DashboardMember,
  MemberOption,
  SignOutNote,
} from "@/types/dashboard";
import { COHORT_META } from "@/data/classData";
import {
  formatCompactName,
  formatRelativeTime,
  groupCommentReplies,
} from "@/lib/format";
import { fetchMemberOptions } from "@/lib/dashboard/members";
import { normalizeSignOutNote } from "@/lib/dashboard/yearbook";
import { useYearbook } from "@/hooks/useYearbook";
import type { SaveProfileInput } from "@/hooks/useYearbook";
import { useSuperlatives } from "@/hooks/useSuperlatives";
import { YearbookProfileDialog } from "./YearbookProfileDialog";
import { MemberPickerDialog } from "./MemberPickerDialog";

interface YearbookViewProps {
  member: DashboardMember;
  onAvatarUpdated?: () => void;
}

function CompletionPill({ label, done }: { label: string; done: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium ${
        done
          ? "bg-[#EDF4F6] border-[#BDD3DA] text-[#1E5768]"
          : "bg-[#F8F7F4] border-[#E2E8F0] text-[#64748B]"
      }`}
    >
      {done ? (
        <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
      ) : (
        <CircleDashed className="h-3 w-3" strokeWidth={1.75} />
      )}
      <span>{label}</span>
    </span>
  );
}

export function YearbookView({ member, onAvatarUpdated }: YearbookViewProps) {
  const {
    directory,
    myProfile,
    loading,
    error,
    saving,
    refresh,
    save,
    loadNotes,
    addNote,
  } = useYearbook(member);
  const superlatives = useSuperlatives(member.id);

  const [subTab, setSubTab] = useState<"directory" | "superlatives">(
    "directory"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [notes, setNotes] = useState<SignOutNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [postingNote, setPostingNote] = useState(false);
  const [notePostError, setNotePostError] = useState<string | null>(null);
  const [replyingToNote, setReplyingToNote] = useState<SignOutNote | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [pickerCategoryId, setPickerCategoryId] = useState<string | null>(null);
  const [memberOptions, setMemberOptions] = useState<MemberOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [ballotDrafts, setBallotDrafts] = useState<Record<string, string>>({});
  const [ballotSubmittedBanner, setBallotSubmittedBanner] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );
  const [titleDraft, setTitleDraft] = useState("");
  const [promptDraft, setPromptDraft] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);

  const drawerDialogRef = useRef<HTMLDialogElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);
  const noteSubmittingRef = useRef(false);
  const selectedIdRef = useRef<string | null>(null);
  const pickSubmittingRef = useRef(false);
  const ballotSubmittingRef = useRef(false);

  const filteredClassmates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter(
      (person) =>
        person.name.toLowerCase().includes(q) ||
        person.nickname.toLowerCase().includes(q) ||
        person.specialty.toLowerCase().includes(q) ||
        person.matricNo.toLowerCase().includes(q)
    );
  }, [directory, searchQuery]);

  const activeProfile = useMemo(
    () =>
      directory.find((person) => person.id === selectedId) ??
      (myProfile?.id === selectedId ? myProfile : null),
    [directory, myProfile, selectedId]
  );

  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (!selectedId) {
      setNotes([]);
      return;
    }

    let cancelled = false;
    setNotesLoading(true);
    setNotesError(null);

    loadNotes(selectedId)
      .then((next) => {
        if (!cancelled) setNotes(next);
      })
      .catch((error) => {
        if (!cancelled) {
          setNotesError(
            error instanceof Error
              ? error.message
              : "Unable to load the sign-out wall."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setNotesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, loadNotes]);

  const openProfileDrawer = (id: string) => {
    selectedIdRef.current = id;
    setSelectedId(id);
    setNoteInput("");
    setNotePostError(null);
    setReplyingToNote(null);
    drawerDialogRef.current?.showModal();
  };

  const closeProfileDrawer = () => {
    drawerDialogRef.current?.close();
    selectedIdRef.current = null;
    setSelectedId(null);
    setNotePostError(null);
    setReplyingToNote(null);
  };

  const handleSaveProfile = useCallback(
    async (input: SaveProfileInput) => {
      await save(input);
      onAvatarUpdated?.();
    },
    [save, onAvatarUpdated]
  );

  const handlePostSignOutNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (noteSubmittingRef.current || postingNote || !activeProfile) return;

    const trimmed = noteInput.trim();
    const normalized = normalizeSignOutNote(trimmed);
    if (!normalized) return;

    const parentId = replyingToNote?.id ?? null;
    const alreadyPosted = notes.some(
      (entry) =>
        entry.authorId === member.id &&
        (entry.parentId ?? null) === parentId &&
        normalizeSignOutNote(entry.note) === normalized
    );
    if (alreadyPosted) {
      setNotePostError(
        parentId
          ? "You already posted this reply."
          : "You already posted this note on this sign-out wall."
      );
      return;
    }

    const targetId = activeProfile.id;
    noteSubmittingRef.current = true;
    setPostingNote(true);
    setNotePostError(null);

    try {
      const next = await addNote(targetId, trimmed, parentId);
      if (selectedIdRef.current === targetId) {
        setNotes(next);
        setNoteInput("");
        setReplyingToNote(null);
      }
    } catch (error) {
      if (selectedIdRef.current === targetId) {
        setNotePostError(
          error instanceof Error
            ? error.message
            : "Unable to add your sign-out note."
        );
      }
    } finally {
      noteSubmittingRef.current = false;
      setPostingNote(false);
    }
  };

  const openPicker = useCallback(
    async (categoryId: string) => {
      setOptionsError(null);
      if (memberOptions.length === 0) {
        setOptionsLoading(true);
        try {
          setMemberOptions(await fetchMemberOptions());
        } catch (error) {
          setOptionsError(
            error instanceof Error
              ? error.message
              : "Unable to load the class list."
          );
          return;
        } finally {
          setOptionsLoading(false);
        }
      }
      setPickerCategoryId(categoryId);
    },
    [memberOptions.length]
  );

  useEffect(() => {
    if (!superlatives.votingOpen) {
      setBallotDrafts({});
      setBallotSubmittedBanner(false);
    }
  }, [superlatives.votingOpen]);

  const handlePickMember = async (memberId: string) => {
    if (!pickerCategoryId || pickSubmittingRef.current || superlatives.saving) {
      return;
    }
    pickSubmittingRef.current = true;
    try {
      const ok = await superlatives.nominateMember(pickerCategoryId, memberId);
      if (ok) setPickerCategoryId(null);
    } finally {
      pickSubmittingRef.current = false;
    }
  };

  const handleSelectBallotNominee = (categoryId: string, nomineeId: string) => {
    setBallotSubmittedBanner(false);
    setBallotDrafts((prev) => ({ ...prev, [categoryId]: nomineeId }));
  };

  const resetAdminForm = () => {
    setEditingCategoryId(null);
    setTitleDraft("");
    setPromptDraft("");
    setAdminError(null);
  };

  const startEditCategory = (id: string, title: string, prompt: string) => {
    setEditingCategoryId(id);
    setTitleDraft(title);
    setPromptDraft(prompt);
    setAdminError(null);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = titleDraft.trim();
    if (!title) {
      setAdminError("Enter a title for the award.");
      return;
    }

    const ok = editingCategoryId
      ? await superlatives.editCategory(
          editingCategoryId,
          title,
          promptDraft.trim()
        )
      : await superlatives.addCategory(title, promptDraft.trim());

    if (ok) resetAdminForm();
    else setAdminError("Unable to save that title.");
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm("Delete this title and all its nominations?")) return;
    await superlatives.removeCategory(id);
  };

  const pickerCategory = superlatives.categories.find(
    (category) => category.id === pickerCategoryId
  );

  const totalNominees = superlatives.categories.reduce(
    (total, category) => total + category.nominees.length,
    0
  );

  const votableCategories = superlatives.categories.filter(
    (category) => category.nominees.length > 0
  );
  const votedCategoriesCount = votableCategories.filter((category) =>
    Boolean(category.myVoteNomineeId)
  ).length;
  const pendingBallotVotes = votableCategories
    .filter((category) => {
      if (category.myVoteNomineeId) return false;
      const chosenNomineeId = ballotDrafts[category.id];
      return Boolean(
        chosenNomineeId &&
          category.nominees.some((nominee) => nominee.id === chosenNomineeId)
      );
    })
    .map((category) => ({
      categoryId: category.id,
      nomineeId: ballotDrafts[category.id],
    }));

  const handleSubmitBallot = async () => {
    if (
      ballotSubmittingRef.current ||
      superlatives.saving ||
      pendingBallotVotes.length === 0
    ) {
      return;
    }
    ballotSubmittingRef.current = true;
    try {
      const ok = await superlatives.submitBallot(pendingBallotVotes);
      if (ok) {
        setBallotDrafts((prev) => {
          const next = { ...prev };
          for (const vote of pendingBallotVotes) {
            delete next[vote.categoryId];
          }
          return next;
        });
        setBallotSubmittedBanner(true);
      }
    } finally {
      ballotSubmittingRef.current = false;
    }
  };

  const isMyProfileComplete = Boolean(myProfile?.isComplete);
  const canManageSuperlatives =
    member.role === "rep" ||
    Boolean(
      member.committees?.some(
        (committee) => committee.isChair && committee.slug === "awards"
      )
    );
  const roleLabels = [
    ...(member.role === "rep" ? ["Class Rep"] : []),
    ...(member.committees
      ?.filter((committee) => committee.isChair)
      .map((committee) => `${committee.name} Committee Chair`) ?? []),
  ];
  const myProfileImage =
    member.avatarUrl ??
    myProfile?.profilePhotoUrl ??
    myProfile?.finalYearUrl;
  const activeProfileImage =
    activeProfile?.profilePhotoUrl ?? activeProfile?.finalYearUrl;

  return (
    <div className="space-y-5">
      {/* Header + Sub-Tab Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Cohort Yearbook
          </h1>
          <p className="text-xs text-[#64748B] tabular-nums">
            {COHORT_META.totalStudents} graduating students • Class Directory
            &amp; FYB Superlatives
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
          {/* Your profile completion */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-full bg-[#1E5768] text-white text-sm font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                  {myProfileImage ? (
                    <img
                      src={myProfileImage}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    member.initials
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Your yearbook profile
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    {isMyProfileComplete
                      ? "You are in the class directory."
                      : "A bio plus both timeline photos put you in the directory."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  void refresh();
                  setProfileDialogOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] text-white text-xs font-medium cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {isMyProfileComplete ? "Edit profile" : "Complete profile"}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CompletionPill
                label="Clinical bio"
                done={Boolean(myProfile?.bio)}
              />
              <CompletionPill
                label="First-year photo"
                done={Boolean(myProfile?.firstYearPath)}
              />
              <CompletionPill
                label="Final-year photo"
                done={Boolean(myProfile?.finalYearPath)}
              />
            </div>

            {roleLabels.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {roleLabels.map((role) => (
                  <span
                    key={role}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] text-[11px] font-semibold text-[#1E5768]"
                  >
                    <Award className="h-3 w-3" strokeWidth={1.75} />
                    <span>{role}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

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
                placeholder="Search by name, nickname, specialty, or matric..."
                aria-label="Search class directory"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
              />
            </div>
            <span className="text-xs text-[#64748B] tabular-nums">
              {directory.length} of {COHORT_META.totalStudents} profiles complete
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="h-56 rounded-xl bg-[#E2E8F0]/40 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-[#FFFFFF] border border-red-200 rounded-xl p-5 text-center space-y-2">
              <p className="text-xs font-medium text-red-800">{error}</p>
              <button
                type="button"
                onClick={() => void refresh()}
                className="px-3 py-1.5 rounded-lg bg-[#1E5768] text-white text-xs font-medium cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filteredClassmates.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B]">
              {searchQuery.trim()
                ? `No classmates matched “${searchQuery}”.`
                : "No one has completed a yearbook profile yet. Complete yours to be first."}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {filteredClassmates.map((person) => {
                const imageUrl =
                  person.profilePhotoUrl ?? person.finalYearUrl;
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => openProfileDrawer(person.id)}
                    className="text-left bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#1E5768] rounded-xl p-3 flex flex-col gap-3 transition-colors cursor-pointer group"
                  >
                    <div className="aspect-[4/3] w-full rounded-lg bg-[#DBD3C8]/35 border border-[#CFC6B9] overflow-hidden flex items-center justify-center">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={person.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-semibold text-[#1E5768]">
                          {person.initials}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#1E5768] truncate">
                        {person.name}
                      </p>
                      {person.nickname && (
                        <p className="text-[11px] text-[#64748B] truncate">
                          &ldquo;{person.nickname}&rdquo;
                        </p>
                      )}
                      <p className="text-[10px] text-[#64748B] tabular-nums truncate">
                        {person.matricNo}
                      </p>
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
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 max-w-3xl">
          {/* Superlatives header */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                FYB Superlatives{" "}
                {superlatives.votingOpen
                  ? "— Voting"
                  : superlatives.nominationsOpen
                    ? "— Nominations"
                    : superlatives.resultsPublished
                      ? "— Results"
                      : ""}
              </h2>
              <p className="text-xs text-[#64748B] tabular-nums">
                {superlatives.categories.length} titles • {totalNominees}{" "}
                nominees
                {(superlatives.votingOpen || votedCategoriesCount > 0) &&
                votableCategories.length > 0
                  ? ` • ${votedCategoriesCount}/${votableCategories.length} voted`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  superlatives.nominationsOpen
                    ? "bg-[#EDF4F6] border-[#BDD3DA] text-[#1E5768]"
                    : "bg-[#F8F7F4] border-[#E2E8F0] text-[#64748B]"
                }`}
              >
                {superlatives.nominationsOpen ? (
                  <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>
                  {superlatives.nominationsOpen
                    ? "Nominations open"
                    : "Nominations closed"}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  superlatives.votingOpen
                    ? "bg-[#EDF4F6] border-[#BDD3DA] text-[#1E5768]"
                    : "bg-[#F8F7F4] border-[#E2E8F0] text-[#64748B]"
                }`}
              >
                {superlatives.votingOpen ? (
                  <Vote className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>
                  {superlatives.votingOpen ? "Voting open" : "Voting closed"}
                </span>
              </span>
            </div>
          </div>

          {superlatives.error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {superlatives.error}
            </div>
          )}

          {optionsError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {optionsError}
            </div>
          )}

          {/* Chairman controls */}
          {canManageSuperlatives && (
            <div className="bg-[#FFFFFF] border border-[#BDD3DA] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Award committee controls
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Only the Awards committee chair and the class rep see this
                    panel.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={superlatives.saving}
                    onClick={() =>
                      void superlatives.toggleNominations(
                        !superlatives.nominationsOpen
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CFC6B9] bg-[#DBD3C8]/45 hover:bg-[#DBD3C8]/70 disabled:opacity-45 text-xs font-semibold text-[#1E5768] cursor-pointer"
                  >
                    {superlatives.nominationsOpen ? (
                      <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>
                      {superlatives.nominationsOpen
                        ? "Close nominations"
                        : "Open nominations"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      superlatives.saving ||
                      (!superlatives.votingOpen && totalNominees === 0)
                    }
                    onClick={() =>
                      void superlatives.toggleVoting(!superlatives.votingOpen)
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border disabled:opacity-45 text-xs font-semibold cursor-pointer ${
                      superlatives.votingOpen
                        ? "border-[#1E5768] bg-[#1E5768] hover:bg-[#174452] text-white"
                        : "border-[#BDD3DA] bg-[#EDF4F6] hover:bg-[#DCEAF0] text-[#1E5768]"
                    }`}
                  >
                    {superlatives.votingOpen ? (
                      <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Vote className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>
                      {superlatives.votingOpen
                        ? "Close voting"
                        : "Open voting"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={superlatives.saving || totalNominees === 0}
                    onClick={() =>
                      void superlatives.toggleResultsPublished(
                        !superlatives.resultsPublished
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] hover:bg-[#EFECE6] disabled:opacity-45 text-xs font-semibold text-[#0F172A] cursor-pointer"
                  >
                    {superlatives.resultsPublished ? (
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>
                      {superlatives.resultsPublished
                        ? "Hide results"
                        : "Publish results"}
                    </span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleAdminSubmit}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
              >
                <div className="sm:col-span-4">
                  <label
                    htmlFor="sup-title"
                    className="block text-[11px] font-medium text-[#0F172A] mb-1"
                  >
                    Title
                  </label>
                  <input
                    id="sup-title"
                    type="text"
                    maxLength={80}
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    placeholder="e.g., Most Likely to Sleep on Call"
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="sup-prompt"
                    className="block text-[11px] font-medium text-[#0F172A] mb-1"
                  >
                    Prompt
                  </label>
                  <input
                    id="sup-prompt"
                    type="text"
                    maxLength={160}
                    value={promptDraft}
                    onChange={(e) => setPromptDraft(e.target.value)}
                    placeholder="Short description of the award"
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                  />
                </div>

                <div className="sm:col-span-3 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={superlatives.saving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{editingCategoryId ? "Save" : "Add title"}</span>
                  </button>
                  {editingCategoryId && (
                    <button
                      type="button"
                      onClick={resetAdminForm}
                      className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {adminError && (
                <p className="text-[11px] font-medium text-red-700">
                  {adminError}
                </p>
              )}
            </div>
          )}

          {superlatives.loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 rounded-xl bg-[#E2E8F0]/40 animate-pulse"
                />
              ))}
            </div>
          ) : superlatives.categories.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B]">
              {canManageSuperlatives
                ? "No titles yet. Add the first award title above."
                : "The award committee has not added any titles yet. Check back shortly."}
            </div>
          ) : (
            <div className="space-y-3">
              {superlatives.categories.map((category) => {
                const showTallies =
                  canManageSuperlatives || superlatives.resultsPublished;
                const maxVotes = category.nominees.reduce(
                  (max, nominee) => Math.max(max, nominee.voteCount ?? 0),
                  0
                );
                const myNominatedPerson = category.myNominationMemberId
                  ? category.nominees.find(
                      (nominee) =>
                        nominee.memberId === category.myNominationMemberId
                    )
                  : undefined;
                const selectedVoteNomineeId =
                  category.myVoteNomineeId ?? ballotDrafts[category.id];
                const isCategoryVoteLocked = Boolean(category.myVoteNomineeId);

                return (
                  <section
                    key={category.id}
                    className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#0F172A]">
                            {category.title}
                          </h3>
                          {category.myVoteNomineeId && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EDF4F6] border border-[#BDD3DA] text-[10px] font-semibold text-[#1E5768]">
                              <CheckCircle2
                                className="h-3 w-3"
                                strokeWidth={1.75}
                              />
                              <span>Voted</span>
                            </span>
                          )}
                        </div>
                        {category.prompt && (
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {category.prompt}
                          </p>
                        )}
                      </div>

                      {canManageSuperlatives && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              startEditCategory(
                                category.id,
                                category.title,
                                category.prompt
                              )
                            }
                            aria-label={`Edit ${category.title}`}
                            className="p-1.5 rounded-md border border-[#E2E8F0] text-[#64748B] hover:text-[#1E5768] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(category.id)}
                            aria-label={`Delete ${category.title}`}
                            className="p-1.5 rounded-md border border-[#E2E8F0] text-[#64748B] hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      )}
                    </div>

                    {category.nominees.length === 0 ? (
                      <p className="text-xs text-[#64748B] bg-[#F8F7F4] border border-[#E2E8F0] rounded-lg p-3">
                        No nominees yet.
                      </p>
                    ) : superlatives.votingOpen ? (
                      <div
                        role="radiogroup"
                        aria-label={category.title}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                      >
                        {category.nominees.map((nominee) => {
                          const isSelected =
                            selectedVoteNomineeId === nominee.id;
                          const isLockedChoice =
                            category.myVoteNomineeId === nominee.id;
                          return (
                            <button
                              key={nominee.memberId}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={
                                isCategoryVoteLocked || superlatives.saving
                              }
                              onClick={() =>
                                handleSelectBallotNominee(
                                  category.id,
                                  nominee.id
                                )
                              }
                              className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-colors ${
                                isSelected
                                  ? "border-[#1E5768] bg-[#EDF4F6]"
                                  : "border-[#E2E8F0] bg-[#F8F7F4]/60 hover:border-[#BDD3DA]"
                              } ${
                                isCategoryVoteLocked
                                  ? "cursor-default"
                                  : "cursor-pointer"
                              }`}
                            >
                              <span
                                className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? "border-[#1E5768] bg-[#1E5768]"
                                    : "border-[#94A3B8] bg-white"
                                }`}
                              >
                                {isSelected && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                )}
                              </span>
                              <span className="h-8 w-8 rounded-full bg-[#DBD3C8]/70 border border-[#CFC6B9] text-[#1E5768] text-[11px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                                {nominee.avatarUrl ? (
                                  <img
                                    src={nominee.avatarUrl}
                                    alt={nominee.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  nominee.initials
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#0F172A] truncate">
                                  {nominee.name}
                                </p>
                                <p className="text-[10px] text-[#64748B] tabular-nums truncate">
                                  {nominee.matricNo}
                                  {showTallies &&
                                  typeof nominee.voteCount === "number"
                                    ? ` • ${nominee.voteCount} ${
                                        nominee.voteCount === 1
                                          ? "vote"
                                          : "votes"
                                      }`
                                    : ""}
                                </p>
                              </div>
                              {isLockedChoice && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1E5768] text-[10px] font-semibold text-white shrink-0">
                                  Your vote
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {category.nominees.map((nominee) => {
                          const isMyNomination =
                            category.myNominationMemberId === nominee.memberId;
                          const isMyVote =
                            category.myVoteNomineeId === nominee.id;
                          const isWinner =
                            superlatives.resultsPublished &&
                            maxVotes > 0 &&
                            (nominee.voteCount ?? 0) === maxVotes;

                          return (
                            <li
                              key={nominee.memberId}
                              className={`flex items-center gap-2.5 p-2.5 rounded-lg border ${
                                isWinner
                                  ? "border-[#1E5768] bg-[#EDF4F6]/80"
                                  : "border-[#E2E8F0] bg-[#F8F7F4]/60"
                              }`}
                            >
                              <span className="h-8 w-8 rounded-full bg-[#DBD3C8]/70 border border-[#CFC6B9] text-[#1E5768] text-[11px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                                {nominee.avatarUrl ? (
                                  <img
                                    src={nominee.avatarUrl}
                                    alt={nominee.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  nominee.initials
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#0F172A] truncate">
                                  {nominee.name}
                                </p>
                                <p className="text-[10px] text-[#64748B] tabular-nums truncate">
                                  {nominee.matricNo}
                                  {showTallies &&
                                  typeof nominee.voteCount === "number"
                                    ? ` • ${nominee.voteCount} ${
                                        nominee.voteCount === 1
                                          ? "vote"
                                          : "votes"
                                      }`
                                    : ""}
                                </p>
                              </div>
                              {isWinner && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1E5768] text-[10px] font-semibold text-white shrink-0">
                                  Winner
                                </span>
                              )}
                              {!isWinner && isMyVote && (
                                <span className="px-1.5 py-0.5 rounded bg-[#EDF4F6] border border-[#BDD3DA] text-[10px] font-semibold text-[#1E5768] shrink-0">
                                  Your vote
                                </span>
                              )}
                              {!isWinner && !isMyVote && isMyNomination && (
                                <span className="px-1.5 py-0.5 rounded bg-[#DBD3C8]/55 border border-[#CFC6B9] text-[10px] font-semibold text-[#1E5768] shrink-0">
                                  Your pick
                                </span>
                              )}
                              {canManageSuperlatives && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void superlatives.removeNomineeFromCategory(
                                      category.id,
                                      nominee.memberId
                                    )
                                  }
                                  aria-label={`Remove ${nominee.name}`}
                                  className="p-1 rounded-md text-[#64748B] hover:text-red-700 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {superlatives.votingOpen ? (
                      category.nominees.length > 0 && (
                        <p className="text-[11px] text-[#64748B]">
                          {isCategoryVoteLocked
                            ? "Your vote for this category is locked."
                            : "Select a nominee above, then submit your ballot below."}
                        </p>
                      )
                    ) : superlatives.nominationsOpen ? (
                      myNominatedPerson ? (
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#1E5768]">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                          />
                          <span>
                            You nominated {myNominatedPerson.name} (1 nomination
                            per category).
                          </span>
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void openPicker(category.id)}
                          disabled={optionsLoading || superlatives.saving}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CFC6B9] bg-[#DBD3C8]/45 hover:bg-[#DBD3C8]/70 disabled:opacity-45 text-xs font-semibold text-[#1E5768] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Nominate a classmate</span>
                        </button>
                      )
                    ) : (
                      <p className="text-[11px] text-[#64748B]">
                        {superlatives.resultsPublished
                          ? "Results published."
                          : "Nominations and voting are closed."}
                      </p>
                    )}
                  </section>
                );
              })}

              {superlatives.votingOpen && votableCategories.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#BDD3DA] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    {votedCategoriesCount === votableCategories.length ? (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E5768]">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>
                          Ballot submitted — all {votableCategories.length}{" "}
                          categories voted and locked.
                        </span>
                      </p>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-[#0F172A] tabular-nums">
                          Ballot progress: {votedCategoriesCount}/
                          {votableCategories.length} categories voted
                          {pendingBallotVotes.length > 0
                            ? ` • ${pendingBallotVotes.length} selected`
                            : ""}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {ballotSubmittedBanner
                            ? "Your selected votes were saved. You can vote in remaining categories anytime before voting closes."
                            : "Submitted votes are final and cannot be changed."}
                        </p>
                      </>
                    )}
                  </div>

                  {votedCategoriesCount < votableCategories.length && (
                    <button
                      type="button"
                      disabled={
                        pendingBallotVotes.length === 0 || superlatives.saving
                      }
                      onClick={() => void handleSubmitBallot()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Vote className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        {superlatives.saving
                          ? "Submitting..."
                          : `Submit Ballot (${pendingBallotVotes.length})`}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Profile editor */}
      <YearbookProfileDialog
        open={profileDialogOpen}
        member={member}
        profile={myProfile}
        saving={saving}
        onClose={() => setProfileDialogOpen(false)}
        onSave={handleSaveProfile}
      />

      {/* Nomination picker */}
      <MemberPickerDialog
        open={Boolean(pickerCategoryId)}
        title={pickerCategory?.title ?? ""}
        members={memberOptions}
        excludedIds={
          pickerCategory?.myNominationMemberId
            ? [pickerCategory.myNominationMemberId]
            : []
        }
        nominatedIds={
          pickerCategory?.nominees.map((nominee) => nominee.memberId) ?? []
        }
        loading={optionsLoading}
        submitting={superlatives.saving}
        onClose={() => setPickerCategoryId(null)}
        onSelect={(memberId) => void handlePickMember(memberId)}
      />

      {/* Slide-over classmate profile */}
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
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8F7F4]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-full bg-[#1E5768] text-white text-sm font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                  {activeProfileImage ? (
                    <img
                      src={activeProfileImage}
                      alt={activeProfile.name}
                      decoding="async"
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
                    {activeProfile.nickname
                      ? `“${activeProfile.nickname}” • `
                      : ""}
                    {activeProfile.specialty}
                  </p>
                  <p className="text-[10px] text-[#64748B] tabular-nums">
                    {activeProfile.matricNo}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {activeProfile.id === member.id && (
                  <button
                    type="button"
                    onClick={() => {
                      closeProfileDrawer();
                      void refresh();
                      setProfileDialogOpen(true);
                    }}
                    className="p-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-[#1E5768] hover:text-[#174452] cursor-pointer"
                    aria-label="Edit my yearbook profile"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeProfileDrawer}
                  aria-label="Close profile drawer"
                  className="p-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Clinical Bio &amp; Interests
                </h3>
                <p className="text-sm leading-relaxed text-[#0F172A]">
                  {activeProfile.bio || "No bio written yet."}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                  First Year vs. Final Year
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] p-2 space-y-1.5">
                    <div className="aspect-square rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] overflow-hidden flex items-center justify-center">
                      {activeProfile.firstYearUrl ? (
                        <img
                          src={activeProfile.firstYearUrl}
                          alt={`${activeProfile.name} in first year`}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-semibold text-[#64748B]">
                          {activeProfile.initials}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      First Year
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#BDD3DA] bg-[#EDF4F6]/60 p-2 space-y-1.5">
                    <div className="aspect-square rounded-md bg-[#DBD3C8]/65 border border-[#CFC6B9] overflow-hidden flex items-center justify-center">
                      {activeProfile.finalYearUrl ? (
                        <img
                          src={activeProfile.finalYearUrl}
                          alt={`${activeProfile.name} in final year`}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-semibold text-[#1E5768]">
                          {activeProfile.initials}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[#1E5768]">
                      Final Year
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Sign-Out Wall
                  </h3>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {notes.length} notes
                  </span>
                </div>

                {notesLoading ? (
                  <p className="text-xs text-[#64748B] bg-[#F8F7F4] border border-[#E2E8F0] rounded-lg p-3">
                    Loading tributes...
                  </p>
                ) : notesError ? (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                    {notesError}
                  </div>
                ) : notes.length === 0 ? (
                  <p className="text-xs text-[#64748B] bg-[#F8F7F4] border border-[#E2E8F0] rounded-lg p-3">
                    No sign-out tributes yet. Leave the first note below.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {groupCommentReplies(notes).map(({ root, replies }) => (
                      <li key={root.id} className="space-y-1.5">
                        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              title={root.author}
                              className="text-xs font-semibold text-[#0F172A] truncate"
                            >
                              {formatCompactName(root.author)}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingToNote(root);
                                  setNotePostError(null);
                                  noteInputRef.current?.focus();
                                }}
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
                          <p className="text-xs text-[#0F172A] leading-relaxed break-words">
                            {root.note}
                          </p>
                        </div>

                        {replies.length > 0 && (
                          <ul className="ml-3 pl-2.5 border-l-2 border-[#BDD3DA] space-y-1.5">
                            {replies.map(({ item: reply, replyToAuthor }) => (
                              <li
                                key={reply.id}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4]/75 p-2.5 space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    title={reply.author}
                                    className="text-xs font-semibold text-[#0F172A] truncate"
                                  >
                                    {formatCompactName(reply.author)}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingToNote(reply);
                                        setNotePostError(null);
                                        noteInputRef.current?.focus();
                                      }}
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
                                <p className="text-xs text-[#0F172A] leading-relaxed break-words">
                                  {reply.note}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {notePostError && (
              <div
                role="alert"
                className="px-4 py-2 border-t border-red-200 bg-red-50 text-xs text-red-700"
              >
                {notePostError}
              </div>
            )}

            {replyingToNote && (
              <div className="px-4 py-2 border-t border-[#BDD3DA] bg-[#EDF4F6] flex items-center justify-between gap-2 text-[11px] text-[#1E5768]">
                <span className="truncate">
                  Replying to{" "}
                  <strong className="font-semibold">
                    {formatCompactName(replyingToNote.author)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyingToNote(null)}
                  aria-label="Cancel reply"
                  className="p-0.5 text-[#1E5768] hover:text-[#0F172A] cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}

            <form
              onSubmit={handlePostSignOutNote}
              className="p-4 border-t border-[#E2E8F0] bg-[#FFFFFF] flex items-center gap-2"
            >
              <input
                ref={noteInputRef}
                type="text"
                maxLength={1000}
                readOnly={postingNote}
                value={noteInput}
                onChange={(e) => {
                  setNoteInput(e.target.value);
                  if (notePostError) setNotePostError(null);
                }}
                placeholder={
                  replyingToNote
                    ? `Reply to ${formatCompactName(replyingToNote.author)}...`
                    : `Write a sign-out note for ${activeProfile.name.split(" ")[0]}...`
                }
                aria-label="Write a sign-out tribute note"
                className="flex-1 px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
              />
              <button
                type="submit"
                disabled={postingNote || !noteInput.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-medium cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {postingNote
                    ? "Sending..."
                    : replyingToNote
                      ? "Reply"
                      : "Sign"}
                </span>
              </button>
            </form>
          </div>
        )}
      </dialog>
    </div>
  );
}
