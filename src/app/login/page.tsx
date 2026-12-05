import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedMember } from "@/lib/auth";
import { AuthView } from "@/components/AuthView";

async function LoginGate() {
  const member = await getAuthenticatedMember();
  if (member) {
    redirect("/dashboard");
  }
  return <AuthView initialMode="login" />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthView initialMode="login" />}>
      <LoginGate />
    </Suspense>
  );
}
