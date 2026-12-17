import { NextResponse } from "next/server";
import { getAuthenticatedMember } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ALLOWED_KINDS = new Set(["profile", "first_year", "final_year"]);
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function extensionFor(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export async function POST(request: Request) {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid upload payload." },
      { status: 400 }
    );
  }

  const kind = String(formData.get("kind") ?? "");
  const file = formData.get("file");

  if (!ALLOWED_KINDS.has(kind)) {
    return NextResponse.json({ error: "Invalid photo slot." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing image file." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Use a JPEG, PNG, or WebP image." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Images must be 5 MB or smaller after compression." },
      { status: 400 }
    );
  }

  const objectPath = `${member.id}/${kind}-${Date.now()}.${extensionFor(file.type)}`;
  const bytes = await file.arrayBuffer();
  const admin = createSupabaseAdminClient();

  let lastError: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await admin.storage
      .from("yearbook")
      .upload(objectPath, bytes, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (!error) {
      return NextResponse.json({ path: objectPath });
    }
    lastError = error.message;
  }

  return NextResponse.json(
    { error: lastError ?? "Unable to upload image to storage." },
    { status: 502 }
  );
}

export async function DELETE(request: Request) {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const path = typeof body?.path === "string" ? body.path : "";
    if (!path || !path.startsWith(`${member.id}/`) || path.includes("..")) {
      return NextResponse.json({ error: "Forbidden path." }, { status: 403 });
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin.storage.from("yearbook").remove([path]);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
