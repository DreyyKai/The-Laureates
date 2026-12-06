import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  COHORT_EMAIL_FORM_URL,
  findActivatedMemberByMatric,
  findRosterByMatric,
} from "@/lib/roster";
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

    let email: string;

    if (identifier.includes("@")) {
      email = identifier.toLowerCase();
    } else {
      const roster = await findRosterByMatric(identifier);

      if (!roster) {
        return NextResponse.json(
          {
            error:
              "Invalid class member credentials. Verify your matric number or password.",
          },
          { status: 401 }
        );
      }

      if (!roster.email) {
        return NextResponse.json(
          {
            error:
              "Your email is not on the class email list yet. Fill the form, then come back and sign up.",
            code: "EMAIL_MISSING",
            actionUrl: COHORT_EMAIL_FORM_URL,
            actionLabel: "Open the class email form",
          },
          { status: 403 }
        );
      }

      const member = await findActivatedMemberByMatric(roster.matric_no);

      if (!member) {
        return NextResponse.json(
          {
            error:
              "Your email is on file, but your account has not been activated yet. Use Sign Up to set a password.",
            code: "NOT_ACTIVATED",
          },
          { status: 403 }
        );
      }

      email = member.email;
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

    const admin = createSupabaseAdminClient();
    const { data: row, error: memberError } = await admin
      .from("members")
      .select(MEMBER_COLUMNS)
      .eq("id", authData.user.id)
      .maybeSingle();

    if (memberError) {
      console.error("Unable to load member profile", memberError);
      return NextResponse.json(
        {
          error:
            "Unable to load your member profile. Try again in a moment, or contact Sabb if it keeps happening.",
        },
        { status: 500 }
      );
    }

    if (!row) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "Your member profile is missing. Contact Sabb to finish activation.",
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
