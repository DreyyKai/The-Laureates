import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const COHORT_EMAIL_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSeLNX4hWHctqyHSUK-TViZUzjAUnOB2P-c99qYOKnpRd18RkQ/viewform?usp=sharing&ouid=113121031499278362335";

export interface RosterEntry {
  matric_no: string;
  email: string | null;
  full_name: string;
  claimed_by: string | null;
}

export interface RosterDenial {
  error: string;
  code:
    | "NOT_ON_ROSTER"
    | "EMAIL_MISSING"
    | "EMAIL_MISMATCH"
    | "ALREADY_CLAIMED"
    | "NOT_ACTIVATED";
  status: number;
  actionUrl?: string;
  actionLabel?: string;
}

export type RosterCheck =
  | { ok: true; entry: RosterEntry & { email: string } }
  | { ok: false; denial: RosterDenial };

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

/**
 * Accepts the formats members actually type: mixed case, stray spaces,
 * MBBS/MBN/KBB for MBB, omitted leading zeros, and trailing punctuation.
 */
export function normalizeMatric(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = cleaned.match(
    /^(CLS|DEN)(\d{2})(MBBS|MBB|MBN|KBB|DEN)(\d{3,6})$/
  );
  if (!match) return raw.trim().toUpperCase();

  const [, prefix, year, programRaw, numberRaw] = match;
  const program = programRaw === "DEN" ? "DEN" : "MBB";
  const number = numberRaw.padStart(5, "0").slice(-5);
  return `${prefix}/${year}/${program}/${number}`;
}

export async function findRosterByMatric(
  matricNo: string
): Promise<RosterEntry | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("roster")
    .select("matric_no, email, full_name, claimed_by")
    .eq("matric_no", normalizeMatric(matricNo))
    .maybeSingle();

  if (error) throw error;
  return (data as RosterEntry | null) ?? null;
}

export async function findActivatedMemberByMatric(
  matricNo: string
): Promise<{ email: string; matric_no: string } | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("members")
    .select("email, matric_no")
    .eq("matric_no", normalizeMatric(matricNo))
    .maybeSingle();

  if (error) throw error;
  return (data as { email: string; matric_no: string } | null) ?? null;
}

/**
 * Enforces cohort identity checks against the approved roster:
 * - "signup": row must exist, match email, and not yet be activated.
 * - "reset": row must exist, match email, and already be activated.
 */
export function checkRosterEligibility(
  entry: RosterEntry | null,
  submittedEmail: string,
  options?: { mode?: "signup" | "reset" }
): RosterCheck {
  const mode = options?.mode ?? "signup";

  if (!entry) {
    return {
      ok: false,
      denial: {
        status: 403,
        code: "NOT_ON_ROSTER",
        error:
          "That matriculation number is not on the class list. Check it and try again, or contact Sabb.",
      },
    };
  }

  if (!entry.email) {
    return {
      ok: false,
      denial: {
        status: 403,
        code: "EMAIL_MISSING",
        error:
          "Your email is not on the class email list yet, so we cannot send you an OTP. Fill the form, then come back and sign up.",
        actionUrl: COHORT_EMAIL_FORM_URL,
        actionLabel: "Open the class email form",
      },
    };
  }

  if (entry.email.toLowerCase() !== submittedEmail.trim().toLowerCase()) {
    return {
      ok: false,
      denial: {
        status: 403,
        code: "EMAIL_MISMATCH",
        error: `The email you entered does not match the one on file for ${entry.full_name} (${maskEmail(entry.email)}). Use that email, or update it on the form.`,
        actionUrl: COHORT_EMAIL_FORM_URL,
        actionLabel: "Update my email on the form",
      },
    };
  }

  if (mode === "signup" && entry.claimed_by) {
    return {
      ok: false,
      denial: {
        status: 409,
        code: "ALREADY_CLAIMED",
        error: "This account has already been activated. Sign in instead.",
      },
    };
  }

  if (mode === "reset" && !entry.claimed_by) {
    return {
      ok: false,
      denial: {
        status: 403,
        code: "NOT_ACTIVATED",
        error:
          "This account has not been activated yet. Use Sign Up to set your password.",
      },
    };
  }

  return { ok: true, entry: entry as RosterEntry & { email: string } };
}
