import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findMemberEmailByMatric } from "@/lib/roster";
import { mapMemberRow, MEMBER_COLUMNS, type MemberRow } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body?.identifier ?? "").trim();
    const password = String(body?.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json(
        {
          error:
            "Enter your institutional email or matriculation number and password.",
        },
        { status: 400 }
      );
    }

    let email = identifier.toLowerCase();

    if (!identifier.includes("@")) {
      const memberEmail = await findMemberEmailByMatric(identifier);
      if (!memberEmail) {
        return NextResponse.json(
          {
            error:
              "Invalid class member credentials. Verify your matric number or password.",
          },
          { status: 401 }
        );
      }
      email = memberEmail;
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({ email, password });

    if (authError || !authData.user) {
      return NextResponse.json(
        {
          error:
            "Invalid class member credentials. Verify your matric number or password.",
        },
        { status: 401 }
      );
    }

    const { data: row } = await supabase
      .from("members")
      .select(MEMBER_COLUMNS)
      .eq("id", authData.user.id)
      .maybeSingle();

    if (!row) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "Your member profile is missing. Contact the class rep to finish activation.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      member: mapMemberRow(row as MemberRow, authData.user),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process sign-in request." },
      { status: 400 }
    );
  }
}
