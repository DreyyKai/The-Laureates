import type {
  ClearanceItem,
  MerchPreferences,
  Milestone,
  StudyResource,
} from "@/types/dashboard";

export const COHORT_META = {
  badge: "Class of '25 • Final Year",
  cohortName: "The Laureates",
  totalStudents: 159,
};

export const INITIAL_MILESTONES: Milestone[] = [
  {
    id: "ms-written",
    title: "Final MB Written",
    subtitle: "Papers I & II • MCQ + Essay",
    targetIso: "2026-12-18T09:00:00+01:00",
    venue: "Clinical Sciences Auditorium",
  },
  {
    id: "ms-osce",
    title: "OSCE Clinicals",
    subtitle: "16 Stations • Long & Short Cases",
    targetIso: "2027-01-08T08:00:00+01:00",
    venue: "Teaching Hospital Skill Lab",
  },
  {
    id: "ms-oath",
    title: "Induction Oath",
    subtitle: "MDCN Provisional Registration",
    targetIso: "2027-01-29T10:00:00+01:00",
    venue: "College Ceremonial Hall",
  },
];

export const INITIAL_RESOURCES: StudyResource[] = [
  {
    id: "res-1",
    title: "Surgical Long Case Clerking Template",
    rotation: "Surgery",
    uploader: "Tunde Bakare",
    fileType: "PDF",
    fileSize: "1.4 MB",
    updatedAt: "2d ago",
    upvotes: 48,
    upvotedByMe: true,
    summary:
      "Structured 12-minute history and focused abdominal/vascular exam checklist formatted for external examiners.",
  },
  {
    id: "res-2",
    title: "Pediatric Drug Doses Cheat Sheet",
    rotation: "Pediatrics",
    uploader: "Zainab Musa",
    fileType: "PDF",
    fileSize: "820 KB",
    updatedAt: "3d ago",
    upvotes: 63,
    upvotedByMe: false,
    summary:
      "Weight-based mg/kg dosing for IV fluids, antibiotics, anticonvulsants, and neonatal resuscitation meds.",
  },
  {
    id: "res-3",
    title: "OBGYN Partograph Quick Guide",
    rotation: "O&G",
    uploader: "Chidinma Eze",
    fileType: "MD",
    fileSize: "145 KB",
    updatedAt: "5d ago",
    upvotes: 41,
    upvotedByMe: false,
    summary:
      "WHO labour curve plotting rules, alert vs. action line triggers, and oxytocin titration table.",
  },
  {
    id: "res-4",
    title: "Internal Medicine ECG & ABG Rapid Drills",
    rotation: "Medicine",
    uploader: "Kelechi Nwosu",
    fileType: "PDF",
    fileSize: "2.1 MB",
    updatedAt: "1w ago",
    upvotes: 54,
    upvotedByMe: true,
    summary:
      "25 classic ward tracings (STEMI territories, AFib, hyperkalemia) paired with Winter's formula step-by-step.",
  },
  {
    id: "res-5",
    title: "Community Med Biostatistics & EPI Formulas",
    rotation: "Community Med",
    uploader: "Femi Adeyemi",
    fileType: "MD",
    fileSize: "96 KB",
    updatedAt: "1w ago",
    upvotes: 32,
    upvotedByMe: false,
    summary:
      "Sensitivity, specificity, NNT, odds ratios, and maternal mortality indices with worked past-paper drills.",
  },
  {
    id: "res-6",
    title: "Acute Abdomen & Trauma ATLS Checklist",
    rotation: "Surgery",
    uploader: "Samuel Danjuma",
    fileType: "PDF",
    fileSize: "1.1 MB",
    updatedAt: "2w ago",
    upvotes: 37,
    upvotedByMe: false,
    summary:
      "Primary survey ABCDE priorities, burn fluid resuscitation (Parkland), and hernia differentiation matrix.",
  },
  {
    id: "res-7",
    title: "Neonatal Resuscitation & APGAR Flow",
    rotation: "Pediatrics",
    uploader: "Hauwa Bello",
    fileType: "MD",
    fileSize: "118 KB",
    updatedAt: "2w ago",
    upvotes: 29,
    upvotedByMe: false,
    summary:
      "Golden-minute algorithm, bag-mask ventilation landmarks, and exchange blood transfusion thresholds.",
  },
  {
    id: "res-8",
    title: "Antenatal Eclampsia & MgSO4 Protocol",
    rotation: "O&G",
    uploader: "Adaora Okafor",
    fileType: "PDF",
    fileSize: "640 KB",
    updatedAt: "3w ago",
    upvotes: 44,
    upvotedByMe: false,
    summary:
      "Pritchard regimen loading/maintenance doses, toxicity monitoring (patellar reflex, RR, urine output).",
  },
];

export const INITIAL_CLEARANCE_ITEMS: ClearanceItem[] = [
  {
    id: "clr-dues",
    label: "FYB Class Dues",
    description: "Final-year secretariat levy, sign-out logistics & archival fund",
    amount: 25000,
    status: "paid",
    paidDate: "14 Oct 2026",
    receiptRef: "LR26-DUES-042",
  },
  {
    id: "clr-scrubs",
    label: "Custom Scrubs & Jersey",
    description: "Surgical-emerald tailored set + embroidered crest",
    amount: 32000,
    status: "paid",
    paidDate: "03 Nov 2026",
    receiptRef: "LR26-MRCH-042",
  },
  {
    id: "clr-gala",
    label: "Induction Dinner Ticket",
    description: "Single seat • Grand Banquet & Oath Reception",
    amount: 35000,
    status: "pending",
  },
  {
    id: "clr-yearbook",
    label: "Yearbook Print & Crest Folio",
    description: "Hardcover 159-student edition + brass lapel pin",
    amount: 18500,
    status: "pending",
  },
];

export const INITIAL_MERCH_PREFS: MerchPreferences = {
  topSize: "M",
  trouserSize: "M",
  embroideryText: "A. Okafor • MBBS '25",
};
