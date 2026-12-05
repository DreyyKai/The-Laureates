import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedMember } from "@/lib/auth";
import { LaureatesDashboard } from "@/components/LaureatesDashboard";

async function ProtectedDashboard() {
  const member = await getAuthenticatedMember();
  if (!member) {
    redirect("/login");
  }
  return <LaureatesDashboard member={member} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center text-xs font-medium text-[#64748B]">
          Verifying cohort session...
        </div>
      }
    >
      <ProtectedDashboard />
    </Suspense>
  );
}
