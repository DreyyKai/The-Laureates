"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { SPECIALTIES } from "@/data/specialties";

interface AuthViewProps {
  initialMode: "login" | "signup";
}

export function AuthView({ initialMode }: AuthViewProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<{
    url: string;
    label: string;
  } | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  // Login fields
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup & Forgot Password shared fields
  const [email, setEmail] = useState("");
  const [matricNo, setMatricNo] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [otherSpecialty, setOtherSpecialty] = useState("");
  const [otp, setOtp] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const switchMode = (nextMode: "login" | "signup" | "forgot") => {
    if (nextMode === "forgot") {
      const trimmed = identifier.trim();
      if (trimmed.includes("@")) {
        setEmail((prev) => prev || trimmed);
      } else if (trimmed) {
        setMatricNo((prev) => prev || trimmed);
      }
      setOtp("");
      setSignupPassword("");
      setConfirmPassword("");
    }
    setMode(nextMode);
    setError(null);
    setErrorAction(null);
    setOtpNotice(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorAction(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Authentication failed.");
        setErrorAction(
          data?.actionUrl
            ? {
                url: data.actionUrl,
                label: data.actionLabel || "Open link",
              }
            : null
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying credentials.");
      setLoading(false);
    }
  };

  const handleSendOtp = async (purpose: "signup" | "reset") => {
    setError(null);
    setErrorAction(null);
    setOtpNotice(null);

    if (!email.trim() || !matricNo.trim()) {
      setError("Enter your email and matriculation number first to receive an OTP.");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          matricNo: matricNo.trim(),
          purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to send verification OTP.");
        setErrorAction(
          data?.actionUrl
            ? {
                url: data.actionUrl,
                label: data.actionLabel || "Open link",
              }
            : null
        );
        setSendingOtp(false);
        return;
      }
      setOtpNotice(
        `OTP sent to ${data.destination}${
          data.fullName ? ` for ${data.fullName}` : ""
        }.`
      );
      setSendingOtp(false);
    } catch {
      setError("Network error while sending OTP.");
      setSendingOtp(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorAction(null);

    if (signupPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          matricNo,
          otp,
          password: signupPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to reset password.");
        setErrorAction(
          data?.actionUrl
            ? {
                url: data.actionUrl,
                label: data.actionLabel || "Open link",
              }
            : null
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while resetting password.");
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorAction(null);

    if (signupPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const specialtyValue =
      specialty === "Other" ? otherSpecialty.trim() : specialty;

    if (!specialtyValue) {
      setError("Enter your intended specialty.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          matricNo,
          specialty: specialtyValue,
          otp,
          password: signupPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to activate account.");
        setErrorAction(
          data?.actionUrl
            ? {
                url: data.actionUrl,
                label: data.actionLabel || "Open link",
              }
            : null
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while activating account.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#DBD3C8] text-[#0F172A] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="px-4 sm:px-8 h-16 flex items-center justify-between border-b border-[#1E5768]/15 bg-[#DBD3C8]/90">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E5768] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Back</span>
        </Link>

        <div className="flex items-center gap-2">
          <img
            src="/laureates-logo-teal.svg"
            alt="The Laureates Official Logo"
            className="h-7 w-auto object-contain"
          />
          <span className="text-xs font-bold uppercase tracking-wider text-[#1E5768]">
            BUK • Class of &apos;25
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-[#FFFFFF] border border-[#CFC6B9] rounded-2xl overflow-hidden">
          {/* Left Panel: Medical Mascot & Cohort Verification Info */}
          <div className="md:col-span-5 bg-[#EFECE6] border-b md:border-b-0 md:border-r border-[#CFC6B9] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBD3C8]/65 border border-[#CFC6B9] text-[11px] font-semibold text-[#1E5768]">
                <Lock className="h-3 w-3" strokeWidth={1.75} />
                <span>Members-Only Portal</span>
              </div>

              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#1E5768]">
                  The Laureates • Bayero University Kano
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  Restricted to verified final-year MBBS/BDS students for
                  final-year activities and Yearbook access.
                </p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#CFC6B9] bg-[#DBD3C8]">
              <img
                src="/Fennec%20Fox%20Doctor%20Portrait%20(1).png"
                alt="The Laureates Fennec fox mascot in medical coat and scrubs"
                className="w-full aspect-square object-cover object-[72%_28%]"
              />
            </div>

            <div className="space-y-1.5 text-[11px] text-[#64748B]">
              <div className="flex items-center gap-1.5 text-[#1E5768] font-medium">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Supabase session • Offline PWA ready</span>
              </div>
              <p>
                Verify via a one-time OTP sent to the email on your class
                record.
              </p>
              <p>
                Need help?{" "}
                <a
                  href="mailto:thelaureates2025@gmail.com"
                  className="font-medium text-[#1E5768] underline underline-offset-2"
                >
                  thelaureates2025@gmail.com
                </a>
              </p>
            </div>
          </div>

          {/* Right Panel: Login / Sign Up Forms */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 p-1 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-[#1E5768] text-white"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => switchMode("signup")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mode === "signup"
                    ? "bg-[#1E5768] text-white"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign Up</span>
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
              >
                <p>{error}</p>
                {errorAction && (
                  <a
                    href={errorAction.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                  >
                    {errorAction.label}
                    <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                  </a>
                )}
              </div>
            )}

            {otpNotice && (
              <div
                role="status"
                className="px-3.5 py-2.5 rounded-lg bg-[#EDF4F6] border border-[#BDD3DA] text-xs font-medium text-[#1E5768]"
              >
                {otpNotice}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="block text-xs font-medium text-[#0F172A] mb-1"
                  >
                    Email or Matric Number
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="CLS/20/MBB/00042 or member@gmail.com"
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-[#0F172A]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-[11px] font-semibold text-[#1E5768] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter cohort password"
                      className="w-full pl-3 pr-10 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={
                        showLoginPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>
                    {loading ? "Verifying..." : "Sign In to Dashboard"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </form>
            ) : (
              <form
                onSubmit={mode === "forgot" ? handleResetPassword : handleSignup}
                className="space-y-3"
              >
                {mode === "forgot" ? (
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        Reset Password
                      </h2>
                      <p className="text-[11px] leading-relaxed text-[#64748B]">
                        Verify with a 6-digit OTP sent to the email on your
                        class record, then set a new password.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="shrink-0 text-[11px] font-semibold text-[#1E5768] hover:underline cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] leading-relaxed text-[#64748B]">
                    Use the matriculation number and email you submitted to the
                    class email form. Your name is taken from the official class
                    list.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="signup-matric"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Matriculation Number
                    </label>
                    <input
                      id="signup-matric"
                      type="text"
                      required
                      value={matricNo}
                      onChange={(e) => setMatricNo(e.target.value)}
                      placeholder="DEN/20/DEN/00042"
                      className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] uppercase focus:outline-none focus:border-[#1E5768]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="member@gmail.com"
                      className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                    />
                  </div>
                </div>

                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="signup-specialty"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Intended Specialty
                    </label>
                    <select
                      id="signup-specialty"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                    >
                      {SPECIALTIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                      <option value="Other">Other (type your specialty)</option>
                    </select>

                    {specialty === "Other" && (
                      <input
                        id="signup-specialty-other"
                        type="text"
                        required
                        maxLength={80}
                        value={otherSpecialty}
                        onChange={(e) => setOtherSpecialty(e.target.value)}
                        aria-label="Your intended specialty"
                        placeholder="Type your intended specialty"
                        className="mt-2 w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                      />
                    )}
                  </div>
                )}

                {/* Email OTP Verification Input */}
                <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Mail
                      className="h-3.5 w-3.5 text-[#1E5768]"
                      strokeWidth={1.75}
                    />
                    <span className="text-xs font-medium text-[#0F172A]">
                      Verify via Email OTP
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id="signup-otp"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      aria-label="Verification OTP"
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#0F172A] font-mono tracking-wider focus:outline-none focus:border-[#1E5768]"
                    />
                    <button
                      type="button"
                      disabled={sendingOtp}
                      onClick={() =>
                        void handleSendOtp(mode === "forgot" ? "reset" : "signup")
                      }
                      className="px-3 py-2 rounded-lg bg-[#DBD3C8]/75 hover:bg-[#DBD3C8] border border-[#CFC6B9] text-xs font-semibold text-[#1E5768] whitespace-nowrap disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {sendingOtp ? "Sending..." : "Send OTP"}
                    </button>
                  </div>
                </div>

                {/* Password + Confirm Password with Visibility Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      {mode === "forgot" ? "New Password" : "Create Password"}
                    </label>
                    <div className="relative">
                      <input
                        id="signup-password"
                        type={showSignupPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full pl-3 pr-9 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={
                          showSignupPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        {showSignupPassword ? (
                          <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                        ) : (
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirm-password"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      {mode === "forgot"
                        ? "Confirm New Password"
                        : "Confirm Password"}
                    </label>
                    <div className="relative">
                      <input
                        id="signup-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-3 pr-9 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                        ) : (
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>
                    {loading
                      ? mode === "forgot"
                        ? "Updating Password..."
                        : "Activating Account..."
                      : mode === "forgot"
                        ? "Reset Password & Sign In"
                        : "Activate & Enter Portal"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
