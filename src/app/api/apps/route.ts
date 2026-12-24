import { after, NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { mustPayToList } from "@/lib/billing/dodo";
import { createSubmission, queryDirectory } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { emailAdminsAboutSubmission } from "@/lib/notify";
import { appSubmissionSchema } from "@/lib/validation";
import type { ApplePlatform, AppSortOption, PricingModel } from "@/lib/types";

export async function GET(request: Request) {
  await io();
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);

  const result = await queryDirectory({
    q: searchParams.get("q") || undefined,
    platformFilter: searchParams.get("platform") || "all",
    platform: (searchParams.get("platform") as ApplePlatform | "all") || "all",
    category: searchParams.get("category") || "all",
    pricing: (searchParams.get("pricing") as PricingModel | "all") || "all",
    tag: searchParams.get("tag") || "all",
    sort: (searchParams.get("sort") as AppSortOption) || "trending",
    page: Number(searchParams.get("page") || "1"),
    pageSize: Number(searchParams.get("pageSize") || "18"),
    viewerId: user?.id,
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit an application." },
      { status: 401 }
    );
  }

  const limited = await rateLimit(`submit:${user.id}`, 10, 3600);
  if (limited) return limited;

  try {
    const body = await request.json().catch(() => null);
    const parsed = appSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid submission fields.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await createSubmission(
      user,
      parsed.data,
      mustPayToList(user)
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    if (result.app.status === "pending") {
      after(() => emailAdminsAboutSubmission(result.app.name));
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[api/apps POST]", err);
    return NextResponse.json(
      { error: "Unable to save submission." },
      { status: 500 }
    );
  }
}
