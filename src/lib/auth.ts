import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatDisplayName } from "@/lib/format";
import type { CommitteeMembership } from "@/types/dashboard";

export interface AuthenticatedMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  email: string;
  matricNo: string;
  firm: string;
  specialty: string;
  galaTable: string;
  galaToken: string;
  role: "member" | "rep";
  avatarPath?: string;
  nickname?: string;
  clinicalBio?: string;
  committees?: CommitteeMembership[];
  issuedAt: number;
}

export interface MemberRow {
  id: string;
  matric_no: string;
  email: string;
  name: string;
  short_name: string;
  initials: string;
  firm: string;
  specialty: string;
  role: string;
  gala_table: string | null;
  gala_token: string | null;
  avatar_path: string | null;
  nickname: string | null;
  clinical_bio: string | null;
  created_at: string;
}

export const MEMBER_COLUMNS =
  "id, matric_no, email, name, short_name, initials, firm, specialty, role, gala_table, gala_token, avatar_path, nickname, clinical_bio, created_at";

export function mapMemberRow(
  row: MemberRow,
  user?: User
): AuthenticatedMember {
  return {
    id: row.id,
    name: formatDisplayName(row.name),
    shortName: formatDisplayName(row.short_name),
    initials: row.initials,
    email: row.email,
    matricNo: row.matric_no,
    firm: row.firm,
    specialty: row.specialty,
    galaTable: row.gala_table ?? "Unassigned",
    galaToken: row.gala_token ?? "",
    role: row.role === "rep" ? "rep" : "member",
    avatarPath: row.avatar_path ?? undefined,
    nickname: row.nickname ?? undefined,
    clinicalBio: row.clinical_bio ?? undefined,
    issuedAt: user?.created_at
      ? Date.parse(user.created_at)
      : Date.parse(row.created_at),
  };
}

/**
 * Returns the signed-in member only when a roster-backed profile exists.
 * Auth users without a member row are treated as unauthenticated.
 */
export async function getAuthenticatedMember(): Promise<AuthenticatedMember | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  // The browser role only has column-level access to public profile fields,
  // so the private fields (email, gala token) are read server-side.
  const admin = createSupabaseAdminClient();
  const { data: row, error: rowError } = await admin
    .from("members")
    .select(MEMBER_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  if (rowError) {
    console.error("Unable to load member profile", rowError);
    return null;
  }

  if (!row) return null;

  const { data: committeeRows, error: committeeError } = await admin
    .from("committee_members")
    .select("is_chair, committee:committees ( slug, name )")
    .eq("member_id", user.id);

  if (committeeError) {
    console.error("Unable to load committee roles", committeeError);
  }

  const committees: CommitteeMembership[] = (
    (committeeRows ?? []) as unknown as {
      is_chair: boolean;
      committee:
        | { slug: string; name: string }
        | { slug: string; name: string }[]
        | null;
    }[]
  )
    .map((committeeRow) => {
      const committee = Array.isArray(committeeRow.committee)
        ? committeeRow.committee[0] ?? null
        : committeeRow.committee;
      return committee
        ? {
            slug: committee.slug,
            name: committee.name,
            isChair: Boolean(committeeRow.is_chair),
          }
        : null;
    })
    .filter((committee): committee is CommitteeMembership => committee !== null);

  return {
    ...mapMemberRow(row as MemberRow, user),
    committees,
  };
}

export function deriveInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function deriveShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return fullName.trim() || "Member";
  return `${parts[0][0]}. ${parts[parts.length - 1]}`;
}
