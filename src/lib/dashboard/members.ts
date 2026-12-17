"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import { formatDisplayName } from "@/lib/format";
import type { MemberOption } from "@/types/dashboard";

interface MemberRow {
  id: string;
  name: string;
  matric_no: string;
  initials: string;
  avatar_path: string | null;
}

export async function fetchMemberOptions(): Promise<MemberOption[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("members")
    .select("id, name, matric_no, initials, avatar_path")
    .order("matric_no", { ascending: true });

  if (error) throw error;

  const rows = (data ?? []) as MemberRow[];
  const urls = await getSignedUrls(rows.map((row) => row.avatar_path));

  return rows.map((row) => ({
    id: row.id,
    name: formatDisplayName(row.name),
    matricNo: row.matric_no,
    initials: row.initials,
    avatarUrl: row.avatar_path ? urls[row.avatar_path] : undefined,
  }));
}
