import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface RosterEntry {
  matric_no: string;
  email: string;
  full_name: string;
  claimed_by: string | null;
}

/**
 * Roster rows are only readable with the service-role key. This is what keeps
 * signup limited to approved cohort records.
 */
export async function findRosterEntry(
  email: string,
  matricNo: string
): Promise<RosterEntry | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("roster")
    .select("matric_no, email, full_name, claimed_by")
    .eq("matric_no", matricNo.trim().toUpperCase())
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) throw error;
  return (data as RosterEntry | null) ?? null;
}

export async function findMemberEmailByMatric(
  matricNo: string
): Promise<string | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("members")
    .select("email")
    .eq("matric_no", matricNo.trim().toUpperCase())
    .maybeSingle();

  if (error) throw error;
  return (data as { email: string } | null)?.email ?? null;
}
