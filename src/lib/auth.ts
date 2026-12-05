import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
  created_at: string;
}

export const MEMBER_COLUMNS =
  "id, matric_no, email, name, short_name, initials, firm, specialty, role, gala_table, gala_token, avatar_path, created_at";

export function mapMemberRow(
  row: MemberRow,
  user?: User
): AuthenticatedMember {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    initials: row.initials,
    email: row.email,
    matricNo: row.matric_no,
    firm: row.firm,
    specialty: row.specialty,
    galaTable: row.gala_table ?? "Unassigned",
    galaToken: row.gala_token ?? "",
    role: row.role === "rep" ? "rep" : "member",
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

  const { data: row } = await supabase
    .from("members")
    .select(MEMBER_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  return row ? mapMemberRow(row as MemberRow, user) : null;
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
