"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import type {
  SuperlativeCategory,
  SuperlativeNominee,
} from "@/types/dashboard";

interface CategoryRow {
  id: string;
  title: string;
  prompt: string;
  sort_order: number;
}

interface NomineeMember {
  id: string;
  name: string;
  matric_no: string;
  initials: string;
  avatar_path: string | null;
}

interface NomineeRow {
  category_id: string;
  member_id: string;
  created_at: string;
  member: NomineeMember | NomineeMember[] | null;
}

interface SettingRow {
  value: { nominations_open?: boolean } | null;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export interface SuperlativeSnapshot {
  categories: SuperlativeCategory[];
  nominationsOpen: boolean;
}

export async function fetchSuperlatives(): Promise<SuperlativeSnapshot> {
  const supabase = getSupabaseBrowserClient();

  const [categoriesResult, nomineesResult, settingResult] = await Promise.all([
    supabase
      .from("superlative_categories")
      .select("id, title, prompt, sort_order")
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true }),
    supabase
      .from("superlative_nominees")
      .select(
        `
          category_id,
          member_id,
          created_at,
          member:members!superlative_nominees_member_id_fkey (
            id, name, matric_no, initials, avatar_path
          )
        `
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("app_settings")
      .select("value")
      .eq("key", "superlatives")
      .maybeSingle(),
  ]);

  if (categoriesResult.error) throw categoriesResult.error;
  if (nomineesResult.error) throw nomineesResult.error;
  if (settingResult.error) throw settingResult.error;

  const categories = (categoriesResult.data ?? []) as CategoryRow[];
  const nominees = (nomineesResult.data ?? []) as unknown as NomineeRow[];
  const setting = settingResult.data as SettingRow | null;

  const avatarUrls = await getSignedUrls(
    nominees.map((nominee) => one(nominee.member)?.avatar_path ?? null)
  );

  const byCategory = new Map<string, SuperlativeNominee[]>();
  for (const nominee of nominees) {
    const member = one(nominee.member);
    if (!member) continue;
    const list = byCategory.get(nominee.category_id) ?? [];
    list.push({
      memberId: nominee.member_id,
      name: member.name,
      matricNo: member.matric_no,
      initials: member.initials,
      avatarUrl: member.avatar_path
        ? avatarUrls[member.avatar_path]
        : undefined,
    });
    byCategory.set(nominee.category_id, list);
  }

  return {
    categories: categories.map((category) => ({
      id: category.id,
      title: category.title,
      prompt: category.prompt,
      sortOrder: category.sort_order,
      nominees: byCategory.get(category.id) ?? [],
    })),
    nominationsOpen: Boolean(setting?.value?.nominations_open),
  };
}

export async function nominate(
  categoryId: string,
  memberId: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("superlative_nominees").insert({
    category_id: categoryId,
    member_id: memberId,
  });

  // Unique (category_id, member_id) means this person is already nominated.
  if (error && error.code !== "23505") throw error;
}

export async function removeNominee(
  categoryId: string,
  memberId: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("superlative_nominees")
    .delete()
    .eq("category_id", categoryId)
    .eq("member_id", memberId);
  if (error) throw error;
}

export async function createCategory(
  title: string,
  prompt: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { count, error: countError } = await supabase
    .from("superlative_categories")
    .select("id", { count: "exact", head: true });
  if (countError) throw countError;

  const { error } = await supabase.from("superlative_categories").insert({
    title,
    prompt,
    sort_order: (count ?? 0) + 1,
  });
  if (error) throw error;
}

export async function updateCategory(
  id: string,
  title: string,
  prompt: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("superlative_categories")
    .update({ title, prompt })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("superlative_categories")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function setNominationsOpen(open: boolean): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("app_settings").upsert(
    {
      key: "superlatives",
      value: { nominations_open: open },
    },
    { onConflict: "key" }
  );
  if (error) throw error;
}
