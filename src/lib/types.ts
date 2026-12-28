export type UserRole = "user" | "developer" | "admin";
export type AccountStatus = "active" | "suspended";
export type ApplePlatform = "macos" | "iphone" | "ipad" | "universal";
export type PricingModel =
  | "free"
  | "paid"
  | "freemium"
  | "subscription"
  | "free_trial";
export type AppStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "unpublished";
export type ReportTargetType = "app" | "comment";
export type ReportStatus = "open" | "resolved" | "dismissed";
export type AppSortOption =
  | "trending"
  | "popular"
  | "recent"
  | "most_voted"
  | "alphabetical";

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string;
  websiteUrl: string | null;
  twitterHandle: string | null;
  githubHandle: string | null;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string;
  websiteUrl: string | null;
  twitterHandle: string | null;
  githubHandle: string | null;
  role: UserRole;
  createdAt: string;
}

export interface Developer {
  id: string;
  ownerUserId: string | null;
  slug: string;
  name: string;
  avatarUrl: string | null;
  description: string;
  websiteUrl: string | null;
  twitterUrl: string | null;
  githubUrl: string | null;
  isVerified: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  appCount?: number;
  platforms?: ApplePlatform[];
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  appCount?: number;
  covers?: string[];
}

export interface Tag {
  id: string;
  slug: string;
  name: string;
}

export interface AppSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  iconUrl: string;
  /** The first screenshots, shown after the icon on a tile. */
  previews: string[];
  platforms: ApplePlatform[];
  category: Category;
  developer: {
    id: string;
    slug: string;
    name: string;
    isVerified: boolean;
  };
  pricingModel: PricingModel;
  priceDisplay: string | null;
  isPriceVerified: boolean;
  status: AppStatus;
  isFeatured: boolean;
  isHiddenGem: boolean;
  isDemo: boolean;
  upvoteCount: number;
  bookmarkCount: number;
  commentCount: number;
  weeklyVotes?: number;
  todayVotes?: number;
  hasUpvoted?: boolean;
  hasBookmarked?: boolean;
  publishedAt: string | null;
  createdAt: string;
  /** Monday of its launch week. Null for apps listed without a launch. */
  launchWeek: string | null;
}

export interface AppDetail extends AppSummary {
  description: string;
  screenshots: string[];
  videoUrl: string | null;
  websiteUrl: string;
  appStoreUrl: string | null;
  macAppStoreUrl: string | null;
  version: string | null;
  lastVerifiedAt: string | null;
  submittedBy: string | null;
  tags: Tag[];
  developerFull: Developer;
  editorialNote?: string;
}

export interface CommentItem {
  id: string;
  appId: string;
  userId: string;
  parentId: string | null;
  body: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl: string | null;
    role: UserRole;
  };
  replies: CommentItem[];
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  description: string;
  userId: string;
  isPublic: boolean;
  isCurated: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl: string | null;
  };
  appCount: number;
  /** Icons of up to four of its apps. */
  covers: string[];
  apps?: AppSummary[];
}

export interface SubmissionRecord {
  id: string;
  appId: string;
  submitterId: string;
  status: AppStatus;
  submissionNotes: string;
  reviewerId: string | null;
  reviewerNotes: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  app: AppDetail;
  submitter: PublicUser;
}

export interface ReportRecord {
  id: string;
  reporterId: string | null;
  targetType: ReportTargetType;
  targetAppId: string | null;
  targetCommentId: string | null;
  reason: string;
  details: string;
  status: ReportStatus;
  resolvedBy: string | null;
  resolutionNote: string;
  createdAt: string;
  resolvedAt: string | null;
  targetAppName?: string | null;
  targetAppSlug?: string | null;
  targetCommentBody?: string | null;
  reporterUsername?: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface DirectoryFilters {
  q?: string;
  platform?: ApplePlatform | "all";
  category?: string;
  pricing?: PricingModel | "all";
  tag?: string;
  sort?: AppSortOption;
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}
