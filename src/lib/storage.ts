"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export const YEARBOOK_BUCKET = "yearbook";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type PhotoKind = "profile" | "first_year" | "final_year";

function extensionFor(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return "Use a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Images must be 5 MB or smaller.";
  }
  return null;
}

export async function uploadImage(
  memberId: string,
  kind: PhotoKind,
  file: File
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const supabase = getSupabaseBrowserClient();
  const path = `${memberId}/${kind}-${Date.now()}.${extensionFor(file.type)}`;

  const { error } = await supabase.storage
    .from(YEARBOOK_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) throw error;
  return path;
}

export async function removeImage(path?: string | null): Promise<void> {
  if (!path) return;
  const supabase = getSupabaseBrowserClient();
  await supabase.storage.from(YEARBOOK_BUCKET).remove([path]);
}

export async function getSignedUrl(
  path?: string | null,
  expiresIn = 60 * 60 * 24
): Promise<string | undefined> {
  if (!path) return undefined;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(YEARBOOK_BUCKET)
    .createSignedUrl(path, expiresIn);

  if (error || !data?.signedUrl) return undefined;
  return data.signedUrl;
}

export async function getSignedUrls(
  paths: (string | null | undefined)[],
  expiresIn = 60 * 60 * 24
): Promise<Record<string, string>> {
  const unique = Array.from(
    new Set(paths.filter((path): path is string => Boolean(path)))
  );
  if (unique.length === 0) return {};

  const supabase = getSupabaseBrowserClient();
  const chunks: string[][] = [];
  for (let index = 0; index < unique.length; index += 100) {
    chunks.push(unique.slice(index, index + 100));
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      supabase.storage.from(YEARBOOK_BUCKET).createSignedUrls(chunk, expiresIn)
    )
  );

  const urls: Record<string, string> = {};
  for (const { data, error } of responses) {
    if (error || !data) continue;
    for (const item of data) {
      if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
    }
  }
  return urls;
}
