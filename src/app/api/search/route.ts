import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { queryDirectory, searchAutocomplete } from "@/lib/db";
import type { AppSortOption, PricingModel } from "@/lib/types";

export async function GET(request: Request) {
  await io();
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const mode = searchParams.get("mode") || "autocomplete";

  if (mode === "full") {
    const results = await queryDirectory({
      q,
      platformFilter: searchParams.get("platform") || "all",
      category: searchParams.get("category") || "all",
      pricing: (searchParams.get("pricing") as PricingModel | "all") || "all",
      sort: (searchParams.get("sort") as AppSortOption) || "trending",
      page: Number(searchParams.get("page") || "1"),
      pageSize: 18,
      viewerId: user?.id,
    });
    return NextResponse.json(results);
  }

  const suggestions = await searchAutocomplete(q);
  return NextResponse.json(suggestions);
}
