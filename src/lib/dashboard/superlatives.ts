"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSignedUrls } from "@/lib/storage";
import { formatDisplayName } from "@/lib/format";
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
  id: string;
  category_id: string;
  member_id: string;
  created_at: string;
  member: NomineeMember | NomineeMember[] | null;
}

interface SettingRow {
  value: {
    nominations_open?: boolean;
    voting_open?: boolean;
    results_published?: boolean;
  } | null;
}

interface MyNominationRow {
  category_id: string;
  nominee_id: string;
}

interface MyVoteRow {
  category_id: string;
  nominee_id: string;
}

interface TallyRow {
  category_id: string;
  nominee_id: string;
  vote_count: number | string;
}

export interface BallotVoteInput {
  categoryId: string;
  nomineeId: string;
}

export interface SuperlativeSettings {
  nominationsOpen: boolean;
  votingOpen: boolean;
  resultsPublished: boolean;
}

export interface SuperlativeSnapshot extends SuperlativeSettings {
  categories: SuperlativeCategory[];
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function isMissingSchemaError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "42883" ||
    error.code === "PGRST202" ||
    error.code === "PGRST205"
  );
}

export async function fetchSuperlatives(): Promise<SuperlativeSnapshot> {
  const supabase = getSupabaseBrowserClient();

  const [
    categoriesResult,
    nomineesResult,
    settingResult,
    myVotesResult,
    myNominationsResult,
    talliesResult,
  ] = await Promise.all([
    supabase
      .from("superlative_categories")
      .select("id, title, prompt, sort_order")
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true }),
    supabase
      .from("superlative_nominees")
      .select(
        `
          id,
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
    supabase.from("superlative_votes").select("category_id, nominee_id"),
    supabase.from("superlative_nominations").select("category_id, nominee_id"),
    supabase.rpc("get_superlative_tallies"),
  ]);

  if (categoriesResult.error) throw categoriesResult.error;
  if (nomineesResult.error) throw nomineesResult.error;
  if (settingResult.error) throw settingResult.error;
  if (myVotesResult.error) throw myVotesResult.error;
  if (myNominationsResult.error && !isMissingSchemaError(myNominationsResult.error)) {
    throw myNominationsResult.error;
  }
  if (talliesResult.error && !isMissingSchemaError(talliesResult.error)) {
    throw talliesResult.error;
  }

  const categories = (categoriesResult.data ?? []) as CategoryRow[];
  const nominees = (nomineesResult.data ?? []) as unknown as NomineeRow[];
  const setting = settingResult.data as SettingRow | null;
  const myVotes = (myVotesResult.data ?? []) as MyVoteRow[];
  const myNominations = (
    myNominationsResult.error ? [] : myNominationsResult.data ?? []
  ) as MyNominationRow[];
  const tallies = (
    talliesResult.error ? [] : talliesResult.data ?? []
  ) as TallyRow[];

  const avatarUrls = await getSignedUrls(
    nominees.map((nominee) => one(nominee.member)?.avatar_path ?? null)
  );

  const voteCountsByNomineeId = new Map<string, number>();
  for (const tally of tallies) {
    voteCountsByNomineeId.set(tally.nominee_id, Number(tally.vote_count) || 0);
  }

  const nomineeMemberById = new Map<string, string>();
  const byCategory = new Map<string, SuperlativeNominee[]>();

  for (const nominee of nominees) {
    nomineeMemberById.set(nominee.id, nominee.member_id);
    const member = one(nominee.member);
    if (!member) continue;
    const list = byCategory.get(nominee.category_id) ?? [];
    list.push({
      id: nominee.id,
      memberId: nominee.member_id,
      name: formatDisplayName(member.name),
      matricNo: member.matric_no,
      initials: member.initials,
      avatarUrl: member.avatar_path
        ? avatarUrls[member.avatar_path]
        : undefined,
      voteCount: voteCountsByNomineeId.has(nominee.id)
        ? voteCountsByNomineeId.get(nominee.id)
        : undefined,
    });
    byCategory.set(nominee.category_id, list);
  }

  const myNominationByCategory = new Map<string, string>();
  for (const row of myNominations) {
    const memberId = nomineeMemberById.get(row.nominee_id);
    if (memberId) {
      myNominationByCategory.set(row.category_id, memberId);
    }
  }

  const myVoteByCategory = new Map<string, string>();
  for (const row of myVotes) {
    myVoteByCategory.set(row.category_id, row.nominee_id);
  }

  return {
    categories: categories.map((category) => ({
      id: category.id,
      title: category.title,
      prompt: category.prompt,
      sortOrder: category.sort_order,
      nominees: byCategory.get(category.id) ?? [],
      myNominationMemberId: myNominationByCategory.get(category.id),
      myVoteNomineeId: myVoteByCategory.get(category.id),
    })),
    nominationsOpen: Boolean(setting?.value?.nominations_open),
    votingOpen: Boolean(setting?.value?.voting_open),
    resultsPublished: Boolean(setting?.value?.results_published),
  };
}

export async function nominate(
  categoryId: string,
  memberId: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.rpc("nominate_superlative", {
    p_category_id: categoryId,
    p_member_id: memberId,
  });

  if (error) {
    if (isMissingSchemaError(error)) {
      throw new Error(
        "Superlatives database update is pending. Please run the latest SQL migration in Supabase."
      );
    }
    throw error;
  }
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

export async function castSuperlativeBallot(
  voterId: string,
  votes: BallotVoteInput[]
): Promise<void> {
  if (votes.length === 0) return;

  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("superlative_votes").insert(
    votes.map((vote) => ({
      voter_id: voterId,
      category_id: vote.categoryId,
      nominee_id: vote.nomineeId,
    }))
  );

  if (error) {
    if (error.code === "23505") {
      throw new Error("You have already voted in one or more selected categories.");
    }
    throw error;
  }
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

export async function updateSuperlativeSettings(
  settings: SuperlativeSettings
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("app_settings").upsert(
    {
      key: "superlatives",
      value: {
        nominations_open: settings.nominationsOpen,
        voting_open: settings.votingOpen,
        results_published: settings.resultsPublished,
      },
    },
    { onConflict: "key" }
  );
  if (error) throw error;
}
