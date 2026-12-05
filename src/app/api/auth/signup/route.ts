import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  deriveInitials,
  deriveShortName,
  mapMemberRow,
  MEMBER_COLUMNS,
  type MemberRow,
} from "@/lib/auth";
import { findRosterEntry } from "@/lib/roster";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const matricNo = String(body?.matricNo ?? "").trim().toUpperCase();
    const specialty = String(body?.specialty ?? "Internal Medicine").trim();
    const otp = String(body?.otp ?? "").trim();
    const password = String(body?.password ?? "");
    const confirmPassword = String(body?.confirmPassword ?? "");

    if (!name || !email || !matricNo || !password || !confirmPassword || !otp) {
      return NextResponse.json(
        { error: "Complete all required fields and enter your verification OTP." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    const roster = await findRosterEntry(email, matricNo);

    if (!roster) {
      return NextResponse.json(
        {
          error:
            "That email and matriculation number are not on the cohort roster.",
        },
        { status: 403 }
      );
    }

    if (roster.claimed_by) {
      return NextResponse.json(
        { error: "This roster entry has already been activated. Sign in instead." },
        { status: 409 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: verified, error: verifyError } = await supabase.auth.verifyOtp(
      {
        email,
        token: otp,
        type: "email",
      }
    );

    if (verifyError || !verified.user) {
      return NextResponse.json(
        {
          error:
            "Invalid or expired OTP. Request a new code for your email and matric number.",
        },
        { status: 403 }
      );
    }

    const user = verified.user;
    const { error: passwordError } = await supabase.auth.updateUser({
      password,
    });

    if (passwordError) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            passwordError.message ||
            "Unable to set your password. Request a new OTP and try again.",
        },
        { status: 400 }
      );
    }

    const displayName = roster.full_name || name;
    const galaToken = `LAUR-26-${matricNo.replace(/[^A-Z0-9]/g, "")}-GALA`;
    const admin = createSupabaseAdminClient();

    const { data: inserted, error: insertError } = await admin
      .from("members")
      .insert({
        id: user.id,
        matric_no: roster.matric_no,
        email,
        name: displayName,
        short_name: deriveShortName(displayName),
        initials: deriveInitials(displayName),
        firm: "Bayero University Kano • Class of '26",
        specialty,
        role: "member",
        gala_table: "Unassigned",
        gala_token: galaToken,
      })
      .select(MEMBER_COLUMNS)
      .single();

    if (insertError || !inserted) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            insertError?.code === "23505"
              ? "This account has already been activated. Sign in instead."
              : "Unable to create your member profile. Contact the class rep.",
        },
        { status: insertError?.code === "23505" ? 409 : 400 }
      );
    }

    await admin
      .from("roster")
      .update({ claimed_by: user.id })
      .eq("matric_no", roster.matric_no)
      .is("claimed_by", null);

    return NextResponse.json(
      { member: mapMemberRow(inserted as MemberRow, user) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to complete cohort registration." },
      { status: 400 }
    );
  }
}
