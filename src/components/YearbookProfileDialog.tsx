"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import type { ClassmateProfile, DashboardMember } from "@/types/dashboard";
import type { SaveProfileInput } from "@/hooks/useYearbook";
import { SPECIALTIES } from "@/data/specialties";
import { validateImageFile } from "@/lib/storage";

interface YearbookProfileDialogProps {
  open: boolean;
  member: DashboardMember;
  profile: ClassmateProfile | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveProfileInput) => Promise<void>;
}

type SlotKind = "profile" | "first_year" | "final_year";

function splitSpecialty(value: string): { choice: string; custom: string } {
  if (SPECIALTIES.includes(value)) {
    return { choice: value, custom: "" };
  }
  const trimmed = value.trim();
  if (trimmed) return { choice: "Other", custom: trimmed };
  return { choice: SPECIALTIES[0], custom: "" };
}

interface PhotoSlotProps {
  inputId: string;
  label: string;
  hint: string;
  fallback: string;
  currentUrl?: string;
  previewUrl?: string;
  canRemove: boolean;
  disabled: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
}

function PhotoSlot({
  inputId,
  label,
  hint,
  fallback,
  currentUrl,
  previewUrl,
  canRemove,
  disabled,
  onFile,
  onRemove,
}: PhotoSlotProps) {
  const imageUrl = previewUrl ?? currentUrl;

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] p-2.5 space-y-2">
      <div>
        <p className="text-[11px] font-semibold text-[#0F172A]">{label}</p>
        <p className="text-[10px] text-[#64748B] leading-snug">{hint}</p>
      </div>

      <div className="aspect-square rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] overflow-hidden flex items-center justify-center">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-lg font-semibold text-[#64748B]">
            {fallback}
          </span>
        )}
      </div>

      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />

      <div className="flex items-center justify-between gap-1.5">
        <label
          htmlFor={inputId}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#FFFFFF] border border-[#E2E8F0] text-[11px] font-medium text-[#1E5768] cursor-pointer ${
            disabled ? "opacity-45 pointer-events-none" : ""
          }`}
        >
          <ImagePlus className="h-3 w-3" strokeWidth={1.75} />
          <span>Choose</span>
        </label>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E8F0] text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-45 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
            <span>Remove</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function YearbookProfileDialog({
  open,
  member,
  profile,
  saving,
  onClose,
  onSave,
}: YearbookProfileDialogProps) {
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [specialtyChoice, setSpecialtyChoice] = useState(SPECIALTIES[0]);
  const [customSpecialty, setCustomSpecialty] = useState("");
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [firstYearFile, setFirstYearFile] = useState<File | null>(null);
  const [finalYearFile, setFinalYearFile] = useState<File | null>(null);
  const [removeProfile, setRemoveProfile] = useState(false);
  const [removeFirstYear, setRemoveFirstYear] = useState(false);
  const [removeFinalYear, setRemoveFinalYear] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const previewsRef = useRef<Record<string, string>>({});

  const clearPreviews = () => {
    for (const url of Object.values(previewsRef.current)) {
      URL.revokeObjectURL(url);
    }
    previewsRef.current = {};
    setPreviews({});
  };

  useEffect(() => {
    if (!open) return;
    setNickname(profile?.nickname ?? "");
    setBio(profile?.bio ?? "");
    const storedSpecialty = profile?.specialty ?? member.specialty;
    const split = splitSpecialty(storedSpecialty);
    setSpecialtyChoice(split.choice);
    setCustomSpecialty(split.custom);
    setProfileFile(null);
    setFirstYearFile(null);
    setFinalYearFile(null);
    setRemoveProfile(false);
    setRemoveFirstYear(false);
    setRemoveFinalYear(false);
    setError(null);
    clearPreviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profile?.id, member.specialty]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(previewsRef.current)) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  if (!open) return null;

  const handleFile = (kind: SlotKind, file: File) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    const previous = previewsRef.current[kind];
    if (previous) URL.revokeObjectURL(previous);

    const url = URL.createObjectURL(file);
    previewsRef.current = { ...previewsRef.current, [kind]: url };
    setPreviews({ ...previewsRef.current });

    if (kind === "profile") {
      setProfileFile(file);
      setRemoveProfile(false);
    } else if (kind === "first_year") {
      setFirstYearFile(file);
      setRemoveFirstYear(false);
    } else {
      setFinalYearFile(file);
      setRemoveFinalYear(false);
    }
  };

  const handleRemove = (kind: SlotKind) => {
    const previous = previewsRef.current[kind];
    if (previous) URL.revokeObjectURL(previous);
    const next = { ...previewsRef.current };
    delete next[kind];
    previewsRef.current = next;
    setPreviews(next);

    if (kind === "profile") {
      setProfileFile(null);
      setRemoveProfile(true);
    } else if (kind === "first_year") {
      setFirstYearFile(null);
      setRemoveFirstYear(true);
    } else {
      setFinalYearFile(null);
      setRemoveFinalYear(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const specialtyValue =
      specialtyChoice === "Other"
        ? customSpecialty.trim()
        : specialtyChoice;

    if (!specialtyValue) {
      setError("Select or enter your intended specialty.");
      return;
    }

    setSubmitting(true);

    try {
      await onSave({
        nickname,
        clinicalBio: bio,
        specialty: specialtyValue,
        profileFile,
        firstYearFile,
        finalYearFile,
        removeProfile,
        removeFirstYear,
        removeFinalYear,
      });
      clearPreviews();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save your yearbook profile."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const busy = saving || submitting;
  const hasFirstYear = Boolean(firstYearFile || (profile?.firstYearPath && !removeFirstYear));
  const hasFinalYear = Boolean(finalYearFile || (profile?.finalYearPath && !removeFinalYear));
  const hasBio = bio.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4"
      onClick={busy ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="yearbook-profile-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] overflow-hidden"
      >
        <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="yearbook-profile-title"
              className="text-sm font-semibold text-[#0F172A]"
            >
              Your Yearbook Profile
            </h2>
            <p className="text-[11px] text-[#64748B] tabular-nums">
              {member.name} • {member.matricNo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close profile editor"
            className="p-1.5 rounded-md border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] disabled:opacity-45 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="yb-nickname"
                className="block text-xs font-medium text-[#0F172A] mb-1"
              >
                Nickname
              </label>
              <input
                id="yb-nickname"
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g., Peds Doc"
                className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
              />
            </div>

            <div>
              <label
                htmlFor="yb-specialty"
                className="block text-xs font-medium text-[#0F172A] mb-1"
              >
                Intended Specialty
              </label>
              <select
                id="yb-specialty"
                value={specialtyChoice}
                onChange={(e) => setSpecialtyChoice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
              >
                {SPECIALTIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
                <option value="Other">Other (type your specialty)</option>
              </select>

              {specialtyChoice === "Other" && (
                <input
                  id="yb-specialty-other"
                  type="text"
                  maxLength={80}
                  value={customSpecialty}
                  onChange={(e) => setCustomSpecialty(e.target.value)}
                  placeholder="Type your intended specialty"
                  aria-label="Your intended specialty"
                  className="mt-2 w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                />
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="yb-bio"
                className="block text-xs font-medium text-[#0F172A]"
              >
                Clinical Bio &amp; Interests
              </label>
              <span className="text-[10px] text-[#64748B] tabular-nums">
                {bio.length}/600
              </span>
            </div>
            <textarea
              id="yb-bio"
              rows={4}
              maxLength={600}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What should the class remember about your clinical years? Interests, favourite rotations, plans..."
              className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768] resize-none"
            />
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
              Photos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PhotoSlot
                inputId="yb-photo-profile"
                label="Profile photo"
                hint="Used on your directory card."
                fallback={member.initials}
                currentUrl={removeProfile ? undefined : profile?.profilePhotoUrl}
                previewUrl={previews.profile}
                canRemove={Boolean(
                  previews.profile ||
                    (profile?.profilePhotoPath && !removeProfile)
                )}
                disabled={busy}
                onFile={(file) => handleFile("profile", file)}
                onRemove={() => handleRemove("profile")}
              />
              <PhotoSlot
                inputId="yb-photo-first"
                label="First Year"
                hint="Required for the directory."
                fallback={member.initials}
                currentUrl={removeFirstYear ? undefined : profile?.firstYearUrl}
                previewUrl={previews.first_year}
                canRemove={Boolean(
                  previews.first_year ||
                    (profile?.firstYearPath && !removeFirstYear)
                )}
                disabled={busy}
                onFile={(file) => handleFile("first_year", file)}
                onRemove={() => handleRemove("first_year")}
              />
              <PhotoSlot
                inputId="yb-photo-final"
                label="Final Year"
                hint="Required for the directory."
                fallback={member.initials}
                currentUrl={removeFinalYear ? undefined : profile?.finalYearUrl}
                previewUrl={previews.final_year}
                canRemove={Boolean(
                  previews.final_year ||
                    (profile?.finalYearPath && !removeFinalYear)
                )}
                disabled={busy}
                onFile={(file) => handleFile("final_year", file)}
                onRemove={() => handleRemove("final_year")}
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#BDD3DA] bg-[#EDF4F6]/60 p-3 text-[11px] leading-relaxed text-[#1E5768]">
            To appear in the class directory you need a Clinical Bio, a
            First Year photo, and a Final Year photo.{" "}
            <span className="font-semibold">
              {hasBio && hasFirstYear && hasFinalYear
                ? "All set."
                : "Missing: " +
                  [
                    !hasBio ? "bio" : null,
                    !hasFirstYear ? "first-year photo" : null,
                    !hasFinalYear ? "final-year photo" : null,
                  ]
                    .filter(Boolean)
                    .join(", ")}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#0F172A] disabled:opacity-45 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
            >
              {busy ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
