"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, UserPlus, X } from "lucide-react";
import type { MemberOption } from "@/types/dashboard";

interface MemberPickerDialogProps {
  open: boolean;
  title: string;
  members: MemberOption[];
  excludedIds: string[];
  nominatedIds?: string[];
  loading?: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSelect: (memberId: string) => void;
}

export function MemberPickerDialog({
  open,
  title,
  members,
  excludedIds,
  nominatedIds = [],
  loading = false,
  submitting = false,
  onClose,
  onSelect,
}: MemberPickerDialogProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((person) => {
      if (excludedIds.includes(person.id)) return false;
      if (!q) return true;
      return (
        person.name.toLowerCase().includes(q) ||
        person.matricNo.toLowerCase().includes(q)
      );
    });
  }, [members, excludedIds, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-picker-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] overflow-hidden"
      >
        <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="member-picker-title"
              className="text-sm font-semibold text-[#0F172A] truncate"
            >
              Nominate for: {title}
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Pick a classmate from the cohort list.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close classmate picker"
            className="p-1.5 rounded-md border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-3 border-b border-[#E2E8F0]">
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or matric number..."
              aria-label="Search classmates"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1E5768]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <p className="p-6 text-center text-xs text-[#64748B]">
              Loading classmates...
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#64748B]">
              No eligible classmates match that search.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {filtered.map((person) => {
                const alreadyNominated = nominatedIds.includes(person.id);
                return (
                  <li key={person.id}>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => onSelect(person.id)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#F8F7F4] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <span className="h-8 w-8 rounded-full bg-[#DBD3C8]/70 border border-[#CFC6B9] text-[#1E5768] text-[11px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                        {person.avatarUrl ? (
                          <img
                            src={person.avatarUrl}
                            alt={person.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          person.initials
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-[#0F172A] truncate">
                          {person.name}
                        </span>
                        <span className="block text-[11px] text-[#64748B] tabular-nums truncate">
                          {person.matricNo}
                        </span>
                      </span>
                      {alreadyNominated && (
                        <span className="px-2 py-0.5 rounded-md bg-[#F8F7F4] border border-[#E2E8F0] text-[10px] font-medium text-[#64748B] shrink-0">
                          On list
                        </span>
                      )}
                      <UserPlus
                        className="h-4 w-4 text-[#1E5768] shrink-0"
                        strokeWidth={1.75}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
