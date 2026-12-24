import { z } from "zod";
import { getBookableWeeks } from "@/lib/launch";

export const APPLE_PLATFORMS = ["macos", "iphone", "ipad", "universal"] as const;
export const PRICING_MODELS = [
  "free",
  "paid",
  "freemium",
  "subscription",
  "free_trial",
] as const;

export const safeUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL including https://")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("http://"),
    "URL must start with https:// or http://"
  );

export const assetOrUrlSchema = z
  .string()
  .trim()
  .min(1, "Asset path or URL is required")
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Must be an uploaded asset path or valid http(s) URL"
  );

export const signUpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,24}$/,
      "Username must be 3–24 characters using lowercase letters, numbers, or underscores"
    ),
});

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, "3–24 lowercase alphanumeric or underscore"),
  bio: z.string().trim().max(300).optional().default(""),
  websiteUrl: safeUrlSchema.optional().or(z.literal("")),
  twitterHandle: z.string().trim().max(50).optional().or(z.literal("")),
  githubHandle: z.string().trim().max(50).optional().or(z.literal("")),
  avatarUrl: assetOrUrlSchema.optional().or(z.literal("")),
});

export const appSubmissionSchema = z.object({
  name: z.string().trim().min(2, "App name is required").max(80),
  tagline: z
    .string()
    .trim()
    .min(8, "Tagline should be at least 8 characters")
    .max(120, "Keep tagline concise (max 120 characters)"),
  description: z
    .string()
    .trim()
    .min(30, "Please provide a meaningful description (at least 30 characters)")
    .max(5000),
  iconUrl: assetOrUrlSchema,
  screenshots: z
    .array(assetOrUrlSchema)
    .min(1, "Add at least one screenshot")
    .max(8, "Maximum 8 screenshots"),
  videoUrl: safeUrlSchema.optional().or(z.literal("")),
  platforms: z
    .array(z.enum(APPLE_PLATFORMS))
    .min(1, "Select at least one supported Apple platform"),
  categoryId: z.string().trim().min(1, "Select a category"),
  pricingModel: z.enum(PRICING_MODELS),
  priceDisplay: z.string().trim().max(60).optional().or(z.literal("")),
  websiteUrl: safeUrlSchema,
  appStoreUrl: safeUrlSchema.optional().or(z.literal("")),
  macAppStoreUrl: safeUrlSchema.optional().or(z.literal("")),
  developerName: z
    .string()
    .trim()
    .min(2, "Developer or company name is required")
    .max(80),
  developerWebsiteUrl: safeUrlSchema.optional().or(z.literal("")),
  version: z.string().trim().max(30).optional().or(z.literal("")),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional().default([]),
  submissionNotes: z.string().trim().max(1000).optional().default(""),
  submitMode: z.enum(["draft", "pending"]).default("pending"),
  launchWeek: z
    .string()
    .refine((week) => getBookableWeeks().includes(week), "Choose a launch week from the list.")
    .optional(),
});

// Fields with a default need an override, or a partial update would reset them.
export const appUpdateSchema = appSubmissionSchema.partial().extend({
  tags: appSubmissionSchema.shape.tags.unwrap().optional(),
  submitMode: z.enum(["draft", "pending"]).optional(),
});

export type AppSubmissionInput = z.infer<typeof appSubmissionSchema>;
export type AppUpdateInput = z.infer<typeof appUpdateSchema>;

export const commentCreateSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, "Comment cannot be empty")
    .max(2000, "Comment cannot exceed 2000 characters"),
  parentId: z.uuid().optional().nullable(),
});

export const collectionCreateSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(80),
  description: z.string().trim().max(400).optional().default(""),
  isPublic: z.boolean().default(true),
});

export const collectionUpdateSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  isPublic: z.boolean().optional(),
  isCurated: z.boolean().optional(),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(["app", "comment"]),
  targetAppId: z.uuid().optional().nullable(),
  targetCommentId: z.uuid().optional().nullable(),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1000).optional().default(""),
});

const id = z.uuid("A valid id is required.");

export const adminAppActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["approve", "reject", "unpublish"]),
    appId: id,
    reviewerNotes: z.string().trim().max(2000).default(""),
  }),
  z.object({
    action: z.literal("feature"),
    appId: id,
    featured: z.boolean(),
    editorialNote: z.string().trim().max(500).default(""),
  }),
  z.object({
    action: z.literal("hidden_gem"),
    appId: id,
    isHiddenGem: z.boolean(),
  }),
  z.object({
    action: z.literal("verify_metadata"),
    appId: id,
    priceDisplay: z.string().trim().max(60).optional(),
    isPriceVerified: z.boolean().optional(),
    version: z.string().trim().max(30).optional(),
  }),
]);

export const adminUserUpdateSchema = z.object({
  userId: id,
  role: z.enum(["user", "developer", "admin"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

export const adminReportUpdateSchema = z.object({
  reportId: id,
  status: z.enum(["resolved", "dismissed"]),
  resolutionNote: z.string().trim().max(1000).optional(),
  removeTarget: z.boolean().default(false),
});

const taxonomyName = z.string().trim().min(1, "Name is required.").max(60);
const taxonomyDescription = z.string().trim().max(300).optional();

export const adminTaxonomyCreateSchema = z.object({
  kind: z.enum(["category", "tag"]),
  name: taxonomyName,
  description: taxonomyDescription,
});

export const adminCategoryUpdateSchema = z.object({
  id,
  name: taxonomyName,
  description: taxonomyDescription,
});
