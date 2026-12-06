"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addSignOutNote,
  deleteTimelinePhoto,
  fetchDirectory,
  fetchMyProfile,
  fetchSignOutNotes,
  saveProfile,
  upsertTimelinePhoto,
  type TimelinePhotoKind,
} from "@/lib/dashboard/yearbook";
import { removeImage, uploadImage } from "@/lib/storage";
import type {
  ClassmateProfile,
  DashboardMember,
  SignOutNote,
} from "@/types/dashboard";

export interface SaveProfileInput {
  nickname: string;
  clinicalBio: string;
  specialty: string;
  profileFile?: File | null;
  firstYearFile?: File | null;
  finalYearFile?: File | null;
  removeProfile?: boolean;
  removeFirstYear?: boolean;
  removeFinalYear?: boolean;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export function useYearbook(member: DashboardMember) {
  const [directory, setDirectory] = useState<ClassmateProfile[]>([]);
  const [myProfile, setMyProfile] = useState<ClassmateProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [nextDirectory, nextMyProfile] = await Promise.all([
        fetchDirectory(),
        fetchMyProfile(member.id),
      ]);
      setDirectory(nextDirectory);
      setMyProfile(nextMyProfile);
      setError(null);
    } catch (error) {
      setError(errorMessage(error, "Unable to load the class directory."));
    } finally {
      setLoading(false);
    }
  }, [member.id]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (input: SaveProfileInput): Promise<void> => {
      setSaving(true);
      setError(null);

      const uploaded: string[] = [];

      try {
        const existing = await fetchMyProfile(member.id);

        let newProfilePath: string | null =
          existing?.profilePhotoPath ?? null;
        let newFirstYearPath: string | null =
          existing?.firstYearPath ?? null;
        let newFinalYearPath: string | null =
          existing?.finalYearPath ?? null;

        if (input.profileFile) {
          newProfilePath = await uploadImage(
            member.id,
            "profile",
            input.profileFile
          );
          uploaded.push(newProfilePath);
        } else if (input.removeProfile) {
          newProfilePath = null;
        }

        if (input.firstYearFile) {
          newFirstYearPath = await uploadImage(
            member.id,
            "first_year",
            input.firstYearFile
          );
          uploaded.push(newFirstYearPath);
        } else if (input.removeFirstYear) {
          newFirstYearPath = null;
        }

        if (input.finalYearFile) {
          newFinalYearPath = await uploadImage(
            member.id,
            "final_year",
            input.finalYearFile
          );
          uploaded.push(newFinalYearPath);
        } else if (input.removeFinalYear) {
          newFinalYearPath = null;
        }

        await saveProfile({
          nickname: input.nickname,
          clinicalBio: input.clinicalBio,
          specialty: input.specialty,
          avatarPath: newProfilePath,
        });

        await syncTimelinePhoto(
          member.id,
          "first_year",
          existing?.firstYearPath,
          newFirstYearPath
        );
        await syncTimelinePhoto(
          member.id,
          "final_year",
          existing?.finalYearPath,
          newFinalYearPath
        );

        if (existing?.profilePhotoPath !== newProfilePath) {
          await removeImage(existing?.profilePhotoPath);
        }

        await refresh();
      } catch (error) {
        for (const path of uploaded) {
          await removeImage(path);
        }
        setError(errorMessage(error, "Unable to save your yearbook profile."));
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [member.id, refresh]
  );

  const loadNotes = useCallback(
    async (targetMemberId: string): Promise<SignOutNote[]> => {
      return fetchSignOutNotes(targetMemberId);
    },
    []
  );

  const addNote = useCallback(
    async (targetMemberId: string, note: string): Promise<SignOutNote[]> => {
      await addSignOutNote(targetMemberId, member.id, note);
      return fetchSignOutNotes(targetMemberId);
    },
    [member.id]
  );

  return {
    directory,
    myProfile,
    loading,
    error,
    saving,
    refresh,
    save,
    loadNotes,
    addNote,
  };
}

async function syncTimelinePhoto(
  memberId: string,
  kind: TimelinePhotoKind,
  previousPath: string | undefined,
  nextPath: string | null
): Promise<void> {
  if (nextPath) {
    await upsertTimelinePhoto(memberId, kind, nextPath);
    if (previousPath && previousPath !== nextPath) {
      await removeImage(previousPath);
    }
    return;
  }

  await deleteTimelinePhoto(memberId, kind);
  if (previousPath) {
    await removeImage(previousPath);
  }
}
