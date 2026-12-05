import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedMember } from "@/lib/auth";
import { AuthView } from "@/components/AuthView";

async function SignupGate() {
  const member = await getAuthenticatedMember();
  if (member) {
    redirect("/dashboard");
  }
  return <AuthView initialMode="signup" />;
}

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthView initialMode="signup" />}>
      <SignupGate />
    </Suspense>
  );
}
