import { Suspense } from "react";
import { getAuthenticatedMember } from "@/lib/auth";
import { MotionLanding } from "@/components/MotionLanding";

async function LandingWithAuthState() {
  const member = await getAuthenticatedMember();
  return (
    <MotionLanding
      isAuthenticated={Boolean(member)}
      memberName={member?.name}
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<MotionLanding isAuthenticated={false} />}>
      <LandingWithAuthState />
    </Suspense>
  );
}
