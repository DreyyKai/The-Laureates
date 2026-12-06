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
import {
  checkRosterEligibility,
  findRosterByMatric,
} from "@/lib/roster";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const matricNo = String(body?.matricNo ?? "").trim();
    const specialty = String(body?.specialty ?? "Internal Medicine").trim();
    const otp = String(body?.otp ?? "").trim();
    const password = String(body?.password ?? "");
    const confirmPassword = String(body?.confirmPassword ?? "");

    if (!email || !matricNo || !password || !confirmPassword || !otp) {
      return NextResponse.json(
        { error: "Complete all required fields and enter your verification OTP." },
        { status: 400 }
      );
    }

    if (!specialty || specialty.toLowerCase() === "other") {
      return NextResponse.json(
        { error: "Select or enter your intended specialty." },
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

    const roster = await findRosterByMatric(matricNo);
    const check = checkRosterEligibility(roster, email);

    if (!check.ok) {
      return NextResponse.json(check.denial, { status: check.denial.status });
    }

    const entry = check.entry;
    const supabase = await createSupabaseServerClient();
    const { data: verified, error: verifyError } = await supabase.auth.verifyOtp(
      {
        email: entry.email,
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

    const displayName = entry.full_name;
    const galaToken = `LAUR-25-${entry.matric_no.replace(/[^A-Z0-9]/g, "")}-GALA`;
    const admin = createSupabaseAdminClient();

    const { data: inserted, error: insertError } = await admin
      .from("members")
      .insert({
        id: user.id,
        matric_no: entry.matric_no,
        email: entry.email,
        name: displayName,
        short_name: deriveShortName(displayName),
        initials: deriveInitials(displayName),
        firm: "Bayero University Kano • Class of '25",
        specialty,
        role: "member",
        gala_table: "Unassigned",
        gala_token: galaToken,
      })
      .select(MEMBER_COLUMNS)
      .single();

    if (insertError || !inserted) {
      await supabase.auth.signOut();

      const alreadyActivated = insertError?.code === "23505";
      if (insertError && !alreadyActivated) {
        console.error("Unable to create member profile", insertError);
      }

      return NextResponse.json(
        {
          error: alreadyActivated
            ? "This account has already been activated. Sign in instead."
            : "Unable to create your member profile. Contact Sabb.",
        },
        {
          status: alreadyActivated ? 409 : 400,
        }
      );
    }

    await admin
      .from("roster")
      .update({ claimed_by: user.id })
      .eq("matric_no", entry.matric_no)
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
