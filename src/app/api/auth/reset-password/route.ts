import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { mapMemberRow, MEMBER_COLUMNS, type MemberRow } from "@/lib/auth";
import { checkRosterEligibility, findRosterByMatric } from "@/lib/roster";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const matricNo = String(body?.matricNo ?? "").trim();
    const otp = String(body?.otp ?? "").trim();
    const password = String(body?.password ?? "");
    const confirmPassword = String(body?.confirmPassword ?? "");

    if (!email || !matricNo || !otp || !password || !confirmPassword) {
      return NextResponse.json(
        {
          error:
            "Complete all required fields and enter your verification OTP.",
        },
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
    const check = checkRosterEligibility(roster, email, { mode: "reset" });

    if (!check.ok) {
      return NextResponse.json(check.denial, { status: check.denial.status });
    }

    const admin = createSupabaseAdminClient();
    const { data: memberRow, error: memberLookupError } = await admin
      .from("members")
      .select(MEMBER_COLUMNS)
      .eq("matric_no", check.entry.matric_no)
      .maybeSingle();

    if (memberLookupError) {
      console.error("Unable to verify member for password reset", memberLookupError);
      return NextResponse.json(
        { error: "Unable to verify your member profile. Try again shortly." },
        { status: 500 }
      );
    }

    if (!memberRow) {
      return NextResponse.json(
        {
          error:
            "This account has not been activated yet. Use Sign Up to set your password.",
          code: "NOT_ACTIVATED",
        },
        { status: 403 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: verified, error: verifyError } =
      await supabase.auth.verifyOtp({
        email: memberRow.email,
        token: otp,
        type: "email",
      });

    if (verifyError || !verified.user) {
      return NextResponse.json(
        {
          error:
            "Invalid or expired OTP. Request a new reset code and try again.",
        },
        { status: 403 }
      );
    }

    if (verified.user.id !== memberRow.id) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "Verified email does not match the member profile for this matric number.",
        },
        { status: 403 }
      );
    }

    const { error: passwordError } = await supabase.auth.updateUser({
      password,
    });

    if (passwordError) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            passwordError.message ||
            "Unable to update your password. Request a new OTP and try again.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      member: mapMemberRow(memberRow as MemberRow, verified.user),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 400 }
    );
  }
}
