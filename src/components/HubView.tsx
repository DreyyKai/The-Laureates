"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageSquareText,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { DashboardMember, TabId } from "@/types/dashboard";
import { COHORT_META } from "@/data/classData";

interface HubViewProps {
  member: DashboardMember;
  onNavigateTab: (tab: TabId) => void;
}

type PostingStatus = "signed_off" | "in_progress" | "upcoming";

interface PostingItem {
  id: string;
  name: string;
  unit: string;
  weeks: string;
  status: PostingStatus;
}

const FINAL_DAY_ISO = "2027-09-26T00:00:00+01:00";

const INITIAL_POSTINGS: PostingItem[] = [
  {
    id: "rot-dermatology-ent-rad",
    name: "Dermatology, ENT & Radiology",
    unit: "6 Weeks (2 weeks each) • 16 Nov – 27 Dec 2026",
    weeks: "Block 1",
    status: "in_progress",
  },
  {
    id: "rot-orthopaedics",
    name: "Orthopaedics",
    unit: "4 Weeks • 04 Jan – 23 May 2027 window",
    weeks: "Block 2",
    status: "upcoming",
  },
  {
    id: "rot-anaesthesia",
    name: "Anaesthesia",
    unit: "4 Weeks • 04 Jan – 23 May 2027 window",
    weeks: "Block 2",
    status: "upcoming",
  },
  {
    id: "rot-ophthalmology",
    name: "Ophthalmology",
    unit: "4 Weeks • 04 Jan – 23 May 2027 window",
    weeks: "Block 2",
    status: "upcoming",
  },
  {
    id: "rot-psychiatry",
    name: "Psychiatry",
    unit: "4 Weeks • 04 Jan – 23 May 2027 window",
    weeks: "Block 2",
    status: "upcoming",
  },
  {
    id: "rot-medicine-iii",
    name: "Medicine III",
    unit: "7 Weeks • 24 May – 29 Aug 2027 window",
    weeks: "Block 3",
    status: "upcoming",
  },
  {
    id: "rot-surgery-iii",
    name: "Surgery III",
    unit: "7 Weeks • 24 May – 29 Aug 2027 window",
    weeks: "Block 3",
    status: "upcoming",
  },
  {
    id: "rot-comm-med-rev",
    name: "Community Medicine Revision",
    unit: "2 Weeks • 30 Aug – 12 Sep 2027",
    weeks: "Block 4",
    status: "upcoming",
  },
  {
    id: "rot-final-mbbs",
    name: "Final MBBS Exam",
    unit: "2 Weeks • 13 Sep – 26 Sep 2027",
    weeks: "Block 5",
    status: "upcoming",
  },
];

function getCountdownParts(nowMs: number) {
  const targetMs = new Date(FINAL_DAY_ISO).getTime();
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

const STATUS_META: Record<
  PostingStatus,
  { label: string; badgeClass: string; next: PostingStatus }
> = {
  signed_off: {
    label: "Signed Off",
    badgeClass: "bg-[#EDF4F6] text-[#1E5768] border-[#BDD3DA]",
    next: "in_progress",
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-[#DBD3C8]/60 text-[#0F172A] border-[#CFC6B9]",
    next: "upcoming",
  },
  upcoming: {
    label: "Upcoming",
    badgeClass: "bg-[#F8F7F4] text-[#64748B] border-[#E2E8F0]",
    next: "signed_off",
  },
};

export function HubView({ member, onNavigateTab }: HubViewProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [postings, setPostings] = useState<PostingItem[]>(INITIAL_POSTINGS);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const parts = nowMs ? getCountdownParts(nowMs) : null;
  const signedOffCount = postings.filter((p) => p.status === "signed_off").length;

  const cyclePostingStatus = (id: string) => {
    setPostings((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: STATUS_META[item.status].next }
          : item
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Hub
          </h1>
          <p className="text-xs text-[#64748B]">
            Welcome back, {member.name} • Bayero University Kano
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBD3C8]/45 border border-[#CFC6B9] text-xs font-medium text-[#1E5768] tabular-nums">
          <CalendarCheck2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Final Day: 26 Sep 2027</span>
        </span>
      </div>

      {/* Large Featured Countdown Card */}
      <section
        aria-label="Countdown to last day of medical school"
        className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl overflow-hidden"
      >
        <div className="bg-[#DBD3C8]/45 border-b border-[#CFC6B9] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#1E5768]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1E5768]">
              Final Day of Medical School
            </span>
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            Sunday, 26 September 2027
          </span>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "Days",
                value: parts ? String(parts.days) : "---",
                accent: true,
              },
              {
                label: "Hours",
                value: parts ? String(parts.hours).padStart(2, "0") : "--",
                accent: false,
              },
              {
                label: "Minutes",
                value: parts ? String(parts.minutes).padStart(2, "0") : "--",
                accent: false,
              },
              {
                label: "Seconds",
                value: parts ? String(parts.seconds).padStart(2, "0") : "--",
                accent: false,
              },
            ].map((unit) => (
              <div
                key={unit.label}
                className={`rounded-xl border p-4 flex flex-col justify-between ${
                  unit.accent
                    ? "bg-[#1E5768] border-[#174452] text-white"
                    : "bg-[#F8F7F4] border-[#E2E8F0] text-[#0F172A]"
                }`}
              >
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    unit.accent ? "text-[#DBD3C8]" : "text-[#64748B]"
                  }`}
                >
                  {unit.label}
                </span>
                <span className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight tabular-nums leading-none">
                  {unit.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] text-xs text-[#64748B]">
            <span>
              The Laureates • Bayero University Kano MBBS/BDS Cohort
            </span>
            <span className="font-medium text-[#1E5768] tabular-nums">
              {COHORT_META.totalStudents} Graduating Members
            </span>
          </div>
        </div>
      </section>

      {/* Clinical Posting Sign-Off Tracker + Quick Portal Jump */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Clinical Posting Tracker"
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden"
        >
          <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-[#1E5768]" strokeWidth={1.75} />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  600L Clinical Posting Flow Chart
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  2025/2026 Session • Tap a badge to update your sign-off status.
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-[#EDF4F6] border border-[#BDD3DA] text-[11px] font-semibold text-[#1E5768] tabular-nums">
              {signedOffCount}/{postings.length} Signed
            </span>
          </div>

          <ul className="divide-y divide-[#E2E8F0]">
            {postings.map((item) => {
              const meta = STATUS_META[item.status];
              return (
                <li
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {item.status === "signed_off" ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[#1E5768] shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Clock
                          className="h-4 w-4 text-[#64748B] shrink-0"
                          strokeWidth={1.75}
                        />
                      )}
                      <span className="text-sm font-medium text-[#0F172A] truncate">
                        {item.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] pl-6 tabular-nums">
                      {item.weeks} • {item.unit}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => cyclePostingStatus(item.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="px-4 py-3 bg-[#F8F7F4] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
            <span>
              <strong className="font-semibold text-[#0F172A]">
                End of Year Break:
              </strong>{" "}
              24 Dec 2026 – 03 Jan 2027
            </span>
            <span>
              <strong className="font-semibold text-[#0F172A]">
                Election Break:
              </strong>{" "}
              14 Jan 2027 – 14 Feb 2027
            </span>
          </div>
        </section>

        {/* Quick Cohort Actions */}
        <section
          aria-label="Cohort Modules"
          className="lg:col-span-5 space-y-3"
        >
          {[
            {
              tab: "feed" as TabId,
              title: "Ward Chronicles",
              desc: "Read firm updates, call logs, and post photos from rounds.",
              icon: MessageSquareText,
            },
            {
              tab: "clearance" as TabId,
              title: "Clearance & Gala Pass",
              desc: "Settle dues, customize scrub sizing, and view your QR pass.",
              icon: ShieldCheck,
            },
            {
              tab: "yearbook" as TabId,
              title: "Yearbook & Superlatives",
              desc: "Sign classmates' walls and submit your FYB superlative ballot.",
              icon: GraduationCap,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigateTab(card.tab)}
                className="w-full text-left bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#1E5768] rounded-xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-[#EDF4F6] border border-[#BDD3DA] text-[#1E5768] flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#1E5768]">
                      {card.title}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {card.desc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-[#64748B] group-hover:text-[#1E5768] shrink-0"
                  strokeWidth={1.75}
                />
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
