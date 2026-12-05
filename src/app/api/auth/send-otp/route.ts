import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findRosterEntry } from "@/lib/roster";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const matricNo = String(body?.matricNo ?? "").trim().toUpperCase();

    if (!email || !matricNo) {
      return NextResponse.json(
        { error: "Enter your email and matriculation number before requesting an OTP." },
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
        {
          error:
            "This roster entry has already been activated. Sign in instead.",
        },
        { status: 409 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        data: {
          full_name: roster.full_name,
          matric_no: roster.matric_no,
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

    return NextResponse.json({ ok: true, destination: maskEmail(email) });
  } catch {
    return NextResponse.json(
      { error: "Unable to send verification OTP." },
      { status: 400 }
    );
  }
}
