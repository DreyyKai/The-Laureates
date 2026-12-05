"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Scissors,
  Ticket,
  X,
} from "lucide-react";
import type {
  ClearanceItem,
  DashboardMember,
  MerchPreferences,
  ScrubSize,
} from "@/types/dashboard";
import { QrCodeSvg } from "./QrCodeSvg";

interface ClearanceViewProps {
  member: DashboardMember;
  items: ClearanceItem[];
  merch: MerchPreferences;
  onPayAllPending: () => void;
  onSaveMerch: (prefs: MerchPreferences) => void;
}

const SIZES: ScrubSize[] = ["XS", "S", "M", "L", "XL", "XXL"];

function formatCurrency(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function ClearanceView({
  member,
  items,
  merch,
  onPayAllPending,
  onSaveMerch,
}: ClearanceViewProps) {
  const [topSize, setTopSize] = useState<ScrubSize>(merch.topSize);
  const [trouserSize, setTrouserSize] = useState<ScrubSize>(merch.trouserSize);
  const [embroideryText, setEmbroideryText] = useState(merch.embroideryText);
  const [savedNotice, setSavedNotice] = useState(false);

  const payDialogRef = useRef<HTMLDialogElement>(null);

  const totals = useMemo(() => {
    const total = items.reduce((acc, item) => acc + item.amount, 0);
    const paid = items
      .filter((i) => i.status === "paid")
      .reduce((acc, item) => acc + item.amount, 0);
    const pending = total - paid;
    const pendingCount = items.filter((i) => i.status === "pending").length;
    const galaCleared =
      items.find((i) => i.id === "clr-gala")?.status === "paid";
    return { total, paid, pending, pendingCount, galaCleared };
  }, [items]);

  const hasUnsavedMerch =
    topSize !== merch.topSize ||
    trouserSize !== merch.trouserSize ||
    embroideryText.trim() !== merch.embroideryText;

  const handleSaveMerch = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveMerch({
      topSize,
      trouserSize,
      embroideryText: embroideryText.trim() || `${member.shortName} • MBBS '26`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleConfirmPayment = () => {
    onPayAllPending();
    payDialogRef.current?.close();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
          Clearance &amp; Induction Pass
        </h1>
        <p className="text-xs text-[#64748B]">
          Dues ledger, scrub tailoring specifications, and Induction Gala admission.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Clearance Status + Merch Customizer */}
        <div className="lg:col-span-7 space-y-5">
          {/* Personal Clearance Status */}
          <section
            aria-label="Personal Clearance Status"
            className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden"
          >
            <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Personal Clearance Status
                </h2>
                <p className="text-xs text-[#64748B] tabular-nums">
                  Paid {formatCurrency(totals.paid)} of {formatCurrency(totals.total)}
                </p>
              </div>

              {totals.pending > 0 ? (
                <button
                  type="button"
                  onClick={() => payDialogRef.current?.showModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] text-white text-xs font-medium tabular-nums transition-colors cursor-pointer"
                >
                  <CreditCard className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Pay Balance ({formatCurrency(totals.pending)})</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EDF4F6] border border-[#BDD3DA] text-xs font-semibold text-[#1E5768]">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>100% Cleared</span>
                </span>
              )}
            </div>

            <ul className="divide-y divide-[#E2E8F0]">
              {items.map((item) => {
                const isPaid = item.status === "paid";
                return (
                  <li
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {isPaid ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[#1E5768] shrink-0"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Clock
                            className="h-4 w-4 text-amber-600 shrink-0"
                            strokeWidth={1.75}
                          />
                        )}
                        <span className="text-sm font-medium text-[#0F172A] truncate">
                          {item.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] pl-6 truncate">
                        {item.description}
                        {item.receiptRef ? ` • Ref ${item.receiptRef}` : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-[#0F172A] tabular-nums">
                        {formatCurrency(item.amount)}
                      </p>
                      <span
                        className={`inline-block text-[11px] font-medium ${
                          isPaid ? "text-[#1E5768]" : "text-amber-700"
                        }`}
                      >
                        {isPaid ? `Paid ${item.paidDate ?? ""}` : "Pending"}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Merch Customizer */}
          <section
            aria-label="Scrubs and Merch Customizer"
            className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 text-[#1E5768]" strokeWidth={1.75} />
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Clinical Scrubs Customizer
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Deep teal (#1E5768) tailored scrub set with chest embroidery.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveMerch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                    Scrub Top Size
                  </span>
                  <div className="grid grid-cols-6 gap-1">
                    {SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setTopSize(sz)}
                        className={`py-1.5 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                          topSize === sz
                            ? "bg-[#1E5768] text-white border-[#1E5768]"
                            : "bg-[#F8F7F4] text-[#64748B] border-[#E2E8F0] hover:text-[#0F172A]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                    Scrub Trouser Size
                  </span>
                  <div className="grid grid-cols-6 gap-1">
                    {SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setTrouserSize(sz)}
                        className={`py-1.5 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                          trouserSize === sz
                            ? "bg-[#1E5768] text-white border-[#1E5768]"
                            : "bg-[#F8F7F4] text-[#64748B] border-[#E2E8F0] hover:text-[#0F172A]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-7">
                  <label
                    htmlFor="embroidery-input"
                    className="block text-xs font-medium text-[#0F172A] mb-1"
                  >
                    Chest Pocket Embroidery (Max 28 chars)
                  </label>
                  <input
                    id="embroidery-input"
                    type="text"
                    maxLength={28}
                    value={embroideryText}
                    onChange={(e) => setEmbroideryText(e.target.value)}
                    placeholder="e.g., A. Okafor • MBBS '26"
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#1E5768]"
                  />
                </div>

                {/* Live Scrub Pocket Preview */}
                <div className="sm:col-span-5">
                  <div className="rounded-lg bg-[#1E5768] border border-[#174452] p-2.5 text-[#DBD3C8] flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded bg-[#DBD3C8] p-1 flex items-center justify-center shrink-0">
                      <img
                        src="/laureates-logo-teal.svg"
                        alt="Crest"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#DBD3C8]/80">
                        Pocket Stitch
                      </p>
                      <p className="text-xs font-semibold text-white truncate">
                        {embroideryText || `${member.shortName} • MBBS '26`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[11px] text-[#64748B]">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1 text-[#1E5768] font-medium">
                      <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Preferences saved for tailoring batch
                    </span>
                  ) : hasUnsavedMerch ? (
                    "Unsaved sizing or embroidery changes"
                  ) : (
                    `Saved: Top ${merch.topSize} / Trouser ${merch.trouserSize}`
                  )}
                </span>

                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Induction Gala Event Pass */}
        <section
          aria-label="Induction Gala Event Pass"
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden"
        >
          {/* Pass Header */}
          <div className="bg-[#DBD3C8]/45 border-b border-[#CFC6B9] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-md bg-[#FFFFFF] border border-[#CFC6B9] p-1 flex items-center justify-center">
                <img
                  src="/laureates-logo-teal.svg"
                  alt="The Laureates Official Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1E5768]">
                  Induction Gala Pass
                </p>
                <p className="text-[11px] text-[#64748B]">
                  29 Jan 2027 • 18:00 WAT
                </p>
              </div>
            </div>
            <Ticket className="h-4 w-4 text-[#1E5768]" strokeWidth={1.75} />
          </div>

          <div className="p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                  Graduand
                </p>
                <p className="text-base font-semibold text-[#0F172A]">
                  {member.name}
                </p>
                <p className="text-xs text-[#64748B] tabular-nums">
                  {member.matricNo} • {member.firm}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                  totals.galaCleared
                    ? "bg-[#EDF4F6] text-[#1E5768] border-[#BDD3DA]"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                {totals.galaCleared ? "Confirmed" : "Provisional"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0]">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                  Seating Assignment
                </p>
                <p className="text-xs font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                  {member.galaTable}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                  Check-In Status
                </p>
                <p className="text-xs font-semibold text-[#1E5768] mt-0.5">
                  {totals.galaCleared ? "Door Ready" : "Awaiting Ticket"}
                </p>
              </div>
            </div>

            {/* Crisp QR Code SVG */}
            <div className="flex flex-col items-center justify-center py-4 px-3 rounded-xl border border-dashed border-[#CFC6B9] bg-[#FFFFFF]">
              <div className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]">
                <QrCodeSvg value={member.galaToken} size={136} />
              </div>
              <p className="mt-2.5 text-xs font-mono font-medium text-[#0F172A] tracking-wider">
                {member.galaToken}
              </p>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Present at Main Banquet Foyer for door scan
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Native Pay Balance Confirmation Modal */}
      <dialog
        ref={payDialogRef}
        aria-labelledby="pay-balance-title"
        onClick={(e) => {
          if (e.target === payDialogRef.current) payDialogRef.current?.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] p-0 text-[#0F172A]"
      >
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2
                id="pay-balance-title"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Settle Pending Clearance
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Instant cohort treasury clearance for {member.matricNo}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => payDialogRef.current?.close()}
              aria-label="Close payment modal"
              className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <ul className="space-y-2 text-xs">
            {items
              .filter((i) => i.status === "pending")
              .map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-[#F8F7F4] border border-[#E2E8F0]"
                >
                  <span className="font-medium text-[#0F172A]">{item.label}</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {formatCurrency(item.amount)}
                  </span>
                </li>
              ))}
          </ul>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-sm font-semibold">
            <span>Total Due</span>
            <span className="text-[#1E5768] tabular-nums">
              {formatCurrency(totals.pending)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => payDialogRef.current?.close()}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={handleConfirmPayment}
              className="px-3.5 py-1.5 rounded-lg bg-[#1E5768] hover:bg-[#174452] text-white text-xs font-medium cursor-pointer"
            >
              Confirm Payment
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
