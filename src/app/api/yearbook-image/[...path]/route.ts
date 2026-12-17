import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_SEGMENT = /^[a-z0-9_.-]+\.(jpg|jpeg|png|webp)$/i;

function contentTypeFor(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".png")) return "image/png";
  return "image/jpeg";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  if (
    !Array.isArray(path) ||
    path.length !== 2 ||
    !UUID_SEGMENT.test(path[0]) ||
    !FILE_SEGMENT.test(path[1])
  ) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new NextResponse("Unauthorized", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const admin = createSupabaseAdminClient();
  const { data: memberRow, error: memberError } = await admin
    .from("members")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (memberError || !memberRow) {
    return new NextResponse("Forbidden", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const objectPath = `${path[0]}/${path[1]}`;
  let downloaded: Blob | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await admin.storage
      .from("yearbook")
      .download(objectPath);
    if (!error && data) {
      downloaded = data;
      break;
    }
    lastError = error;
    const status =
      typeof error === "object" && error !== null && "statusCode" in error
        ? String((error as { statusCode?: unknown }).statusCode)
        : "";
    if (status === "404" || status === "400") break;
  }

  if (!downloaded) {
    const status =
      typeof lastError === "object" &&
      lastError !== null &&
      "statusCode" in lastError &&
      String((lastError as { statusCode?: unknown }).statusCode) === "404"
        ? 404
        : 502;
    return new NextResponse(status === 404 ? "Not found" : "Upstream error", {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const buffer = await downloaded.arrayBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": downloaded.type || contentTypeFor(path[1]),
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
