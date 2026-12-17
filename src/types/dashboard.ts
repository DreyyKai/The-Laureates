export type TabId = "hub" | "feed" | "clearance" | "yearbook";

export interface CommitteeMembership {
  slug: string;
  name: string;
  isChair: boolean;
}

export interface DashboardMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  matricNo: string;
  firm: string;
  galaTable: string;
  galaToken: string;
  role: "member" | "rep";
  specialty: string;
  avatarPath?: string;
  avatarUrl?: string;
  nickname?: string;
  clinicalBio?: string;
  committees?: CommitteeMembership[];
}

export type RotationFilter =
  | "All"
  | "Surgery"
  | "Medicine"
  | "O&G"
  | "Pediatrics"
  | "Community Med";

export type ResourceFileType = "PDF" | "MD";

export interface Milestone {
  id: string;
  title: string;
  subtitle: string;
  targetIso: string;
  venue: string;
}

export interface StudyResource {
  id: string;
  title: string;
  rotation: Exclude<RotationFilter, "All">;
  uploader: string;
  fileType: ResourceFileType;
  fileSize: string;
  updatedAt: string;
  upvotes: number;
  upvotedByMe: boolean;
  summary: string;
}

export interface FeedComment {
  id: string;
  parentId?: string | null;
  authorId: string;
  author: string;
  initials: string;
  text: string;
  createdAt: string;
}

export interface FeedAttachment {
  type: "image" | "clinical-card";
  url?: string;
  caption?: string;
  cardTitle?: string;
  cardLines?: string[];
  cardTag?: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  author: string;
  initials: string;
  authorAvatarUrl?: string;
  rotationBadge: string;
  createdAt: string;
  content: string;
  attachment?: FeedAttachment;
  hearts: number;
  heartedByMe: boolean;
  laughs: number;
  laughedByMe: boolean;
  comments: FeedComment[];
}

export interface ClearanceItem {
  id: string;
  label: string;
  description: string;
  amount: number;
  status: "paid" | "pending";
  paidDate?: string;
  receiptRef?: string;
}

export type ScrubSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export interface MerchPreferences {
  topSize: ScrubSize;
  trouserSize: ScrubSize;
  embroideryText: string;
}

export interface SignOutNote {
  id: string;
  parentId?: string | null;
  authorId: string;
  author: string;
  initials: string;
  note: string;
  createdAt: string;
}

export interface ClassmateProfile {
  id: string;
  matricNo: string;
  name: string;
  initials: string;
  nickname: string;
  specialty: string;
  bio: string;
  profilePhotoPath?: string;
  firstYearPath?: string;
  finalYearPath?: string;
  profilePhotoUrl?: string;
  firstYearUrl?: string;
  finalYearUrl?: string;
  isComplete: boolean;
  signOutWall: SignOutNote[];
}

export interface MemberOption {
  id: string;
  name: string;
  matricNo: string;
  initials: string;
  avatarUrl?: string;
}

export interface SuperlativeNominee {
  id: string;
  memberId: string;
  name: string;
  matricNo: string;
  initials: string;
  avatarUrl?: string;
  voteCount?: number;
}

export interface SuperlativeCategory {
  id: string;
  title: string;
  prompt: string;
  sortOrder: number;
  nominees: SuperlativeNominee[];
  myNominationMemberId?: string;
  myVoteNomineeId?: string;
}
