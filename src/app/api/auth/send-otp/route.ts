import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  checkRosterEligibility,
  findActivatedMemberByMatric,
  findRosterByMatric,
  maskEmail,
} from "@/lib/roster";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const matricNo = String(body?.matricNo ?? "").trim();
    const purpose = body?.purpose === "reset" ? "reset" : "signup";

    if (!email || !matricNo) {
      return NextResponse.json(
        {
          error:
            "Enter your email and matriculation number before requesting an OTP.",
        },
        { status: 400 }
      );
    }

    const roster = await findRosterByMatric(matricNo);
    const check = checkRosterEligibility(roster, email, { mode: purpose });

    if (!check.ok) {
      return NextResponse.json(check.denial, { status: check.denial.status });
    }

    let destinationEmail = check.entry.email;
    if (purpose === "reset") {
      const member = await findActivatedMemberByMatric(check.entry.matric_no);
      if (!member) {
        return NextResponse.json(
          {
            error:
              "This account has not been activated yet. Use Sign Up to set your password.",
            code: "NOT_ACTIVATED",
          },
          { status: 403 }
        );
      }
      destinationEmail = member.email;
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: destinationEmail,
      options:
        purpose === "reset"
          ? { shouldCreateUser: false }
          : {
              shouldCreateUser: true,
              data: {
                full_name: check.entry.full_name,
                matric_no: check.entry.matric_no,
              },
            },
    });

    if (error) {
      const rateLimited =
        error.status === 429 || /rate limit/i.test(error.message);
      return NextResponse.json(
        {
          error: rateLimited
            ? "Too many OTP requests. Wait a few minutes before trying again."
            : "Unable to send the verification email. Try again shortly.",
        },
        { status: rateLimited ? 429 : 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      destination: maskEmail(destinationEmail),
      fullName: check.entry.full_name,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send verification OTP." },
      { status: 400 }
    );
  }
}
