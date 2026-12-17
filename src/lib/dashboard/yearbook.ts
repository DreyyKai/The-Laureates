"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import { formatDisplayName, normalizeCommentText } from "@/lib/format";
import type { ClassmateProfile, SignOutNote } from "@/types/dashboard";

interface PhotoRow {
  kind: "first_year" | "final_year";
  storage_path: string;
}

interface ProfileRow {
  id: string;
  matric_no: string;
  name: string;
  initials: string;
  nickname: string | null;
  specialty: string;
  clinical_bio: string | null;
  avatar_path: string | null;
  member_photos: PhotoRow[] | null;
}

interface SignOutRow {
  id: string;
  parent_id?: string | null;
  author_id: string;
  note: string;
  created_at: string;
  author:
    | { name: string; initials: string }
    | { name: string; initials: string }[]
    | null;
}

function isMissingParentColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    Boolean(error.message?.includes("parent_id"))
  );
}

export function normalizeSignOutNote(note: string): string {
  return normalizeCommentText(note);
}

export interface ProfileSaveInput {
  nickname: string;
  clinicalBio: string;
  specialty: string;
  avatarPath: string | null;
}

export type TimelinePhotoKind = "first_year" | "final_year";

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function photoFor(row: ProfileRow, kind: TimelinePhotoKind): PhotoRow | undefined {
  return (row.member_photos ?? []).find((photo) => photo.kind === kind);
}

function isCompleteRow(row: ProfileRow): boolean {
  return Boolean(
    row.clinical_bio?.trim() &&
      photoFor(row, "first_year") &&
      photoFor(row, "final_year")
  );
}

function toProfile(
  row: ProfileRow,
  urls: Record<string, string>
): ClassmateProfile {
  const firstYear = photoFor(row, "first_year");
  const finalYear = photoFor(row, "final_year");

  return {
    id: row.id,
    matricNo: row.matric_no,
    name: formatDisplayName(row.name),
    initials: row.initials,
    nickname: row.nickname?.trim() ?? "",
    specialty: row.specialty,
    bio: row.clinical_bio?.trim() ?? "",
    profilePhotoPath: row.avatar_path ?? undefined,
    firstYearPath: firstYear?.storage_path,
    finalYearPath: finalYear?.storage_path,
    profilePhotoUrl: row.avatar_path ? urls[row.avatar_path] : undefined,
    firstYearUrl: firstYear ? urls[firstYear.storage_path] : undefined,
    finalYearUrl: finalYear ? urls[finalYear.storage_path] : undefined,
    isComplete: isCompleteRow(row),
    signOutWall: [],
  };
}

const PROFILE_SELECT = `
  id,
  matric_no,
  name,
  initials,
  nickname,
  specialty,
  clinical_bio,
  avatar_path,
  member_photos ( kind, storage_path )
`;

export async function fetchDirectory(): Promise<ClassmateProfile[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("members")
    .select(PROFILE_SELECT)
    .order("matric_no", { ascending: true });

  if (error) throw error;

  const rows = ((data ?? []) as unknown as ProfileRow[]).filter(isCompleteRow);
  const urls = await getSignedUrls(
    rows.flatMap((row) => [
      row.avatar_path,
      photoFor(row, "first_year")?.storage_path,
      photoFor(row, "final_year")?.storage_path,
    ])
  );

  return rows.map((row) => toProfile(row, urls));
}

export async function fetchMyProfile(
  memberId: string
): Promise<ClassmateProfile | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("members")
    .select(PROFILE_SELECT)
    .eq("id", memberId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as ProfileRow;
  const urls = await getSignedUrls([
    row.avatar_path,
    photoFor(row, "first_year")?.storage_path,
    photoFor(row, "final_year")?.storage_path,
  ]);

  return toProfile(row, urls);
}

export async function fetchSignOutNotes(
  targetMemberId: string
): Promise<SignOutNote[]> {
  const supabase = getSupabaseBrowserClient();
  let rows: SignOutRow[] = [];
  const primary = await supabase
    .from("signout_notes")
    .select(
      `
        id,
        parent_id,
        author_id,
        note,
        created_at,
        author:members!signout_notes_author_id_fkey ( name, initials )
      `
    )
    .eq("target_member_id", targetMemberId)
    .order("created_at", { ascending: false });

  if (isMissingParentColumnError(primary.error)) {
    const legacy = await supabase
      .from("signout_notes")
      .select(
        `
          id,
          author_id,
          note,
          created_at,
          author:members!signout_notes_author_id_fkey ( name, initials )
        `
      )
      .eq("target_member_id", targetMemberId)
      .order("created_at", { ascending: false });
    if (legacy.error) throw legacy.error;
    rows = (legacy.data ?? []) as unknown as SignOutRow[];
  } else {
    if (primary.error) throw primary.error;
    rows = (primary.data ?? []) as unknown as SignOutRow[];
  }

  return rows.map((row) => {
    const author = one(row.author);
    return {
      id: row.id,
      parentId: row.parent_id ?? null,
      authorId: row.author_id,
      author: formatDisplayName(author?.name ?? "Classmate"),
      initials: author?.initials ?? "?",
      note: row.note,
      createdAt: row.created_at,
    };
  });
}

export async function addSignOutNote(
  targetMemberId: string,
  authorId: string,
  note: string,
  parentId?: string | null
): Promise<void> {
  const trimmed = note.trim();
  const normalized = normalizeSignOutNote(trimmed);
  if (!normalized) {
    throw new Error("Please write a short note before signing.");
  }

  const supabase = getSupabaseBrowserClient();
  let existingQuery = supabase
    .from("signout_notes")
    .select("id, note")
    .eq("target_member_id", targetMemberId)
    .eq("author_id", authorId);

  if (parentId) {
    existingQuery = existingQuery.eq("parent_id", parentId);
  } else {
    existingQuery = existingQuery.is("parent_id", null);
  }

  let { data: existingNotes, error: checkError } = await existingQuery;
  if (!parentId && isMissingParentColumnError(checkError)) {
    ({ data: existingNotes, error: checkError } = await supabase
      .from("signout_notes")
      .select("id, note")
      .eq("target_member_id", targetMemberId)
      .eq("author_id", authorId));
  }

  if (checkError) throw checkError;

  const alreadySent = (existingNotes ?? []).some(
    (entry) => normalizeSignOutNote(entry.note) === normalized
  );
  if (alreadySent) {
    throw new Error(
      parentId
        ? "You already posted this reply."
        : "You already posted this note on this sign-out wall."
    );
  }

  const { error } = parentId
    ? await supabase.from("signout_notes").insert({
        target_member_id: targetMemberId,
        author_id: authorId,
        note: trimmed,
        parent_id: parentId,
      })
    : await supabase.from("signout_notes").insert({
        target_member_id: targetMemberId,
        author_id: authorId,
        note: trimmed,
      });
  if (error) {
    if (parentId && isMissingParentColumnError(error)) {
      throw new Error(
        "Sign-out wall replies require running the latest SQL migration in Supabase."
      );
    }
    throw error;
  }
}

export async function saveProfile(input: ProfileSaveInput): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.rpc("update_my_profile", {
    p_nickname: input.nickname,
    p_clinical_bio: input.clinicalBio,
    p_avatar_path: input.avatarPath,
    p_specialty: input.specialty,
  });
  if (error) throw error;
}

export async function setMyAvatar(path: string | null): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.rpc("set_my_avatar", {
    p_avatar_path: path,
  });
  if (error) throw error;
}

export async function upsertTimelinePhoto(
  memberId: string,
  kind: TimelinePhotoKind,
  storagePath: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("member_photos").upsert(
    {
      member_id: memberId,
      kind,
      storage_path: storagePath,
    },
    { onConflict: "member_id,kind" }
  );
  if (error) throw error;
}

export async function deleteTimelinePhoto(
  memberId: string,
  kind: TimelinePhotoKind
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("member_photos")
    .delete()
    .eq("member_id", memberId)
    .eq("kind", kind);
  if (error) throw error;
}
