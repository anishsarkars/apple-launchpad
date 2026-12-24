import { connection } from "next/server";
import { getAppBySlug, getLaunchResult } from "@/lib/db";
import { formatLaunchDay, getLaunchPhase } from "@/lib/launch";

const COLORS = {
  light: { fill: "#ffffff", line: "#d2d2d7", ink: "#1d1d1f", muted: "#6e6e73" },
  dark: { fill: "#1d1d1f", line: "#48484a", ink: "#f5f5f7", muted: "#a1a1a6" },
};

/** An image makers put on their own site. It contains no text they entered. */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await connection();
  const { slug } = await context.params;
  const app = await getAppBySlug(slug);
  if (!app) return new Response("Not found", { status: 404 });

  let small = "Featured on";
  let large = "Launchpad";
  if (app.launchWeek) {
    const phase = getLaunchPhase(app.launchWeek);
    if (phase === "upcoming") {
      small = "Launching on Launchpad";
      large = formatLaunchDay(app.launchWeek);
    } else {
      small = phase === "live" ? "Upvote us on" : "Launched on";
      const result = phase === "closed" ? await getLaunchResult(app.id) : null;
      if (result && result.rank <= 3 && result.votes > 0) {
        small = "Launchpad";
        large = `#${result.rank} App of the Week`;
      }
    }
  }

  const theme =
    new URL(request.url).searchParams.get("theme") === "dark" ? "dark" : "light";
  const c = COLORS[theme];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="56" viewBox="0 0 240 56" role="img" aria-label="${small}: ${large}">
<rect x=".5" y=".5" width="239" height="55" rx="14" fill="${c.fill}" stroke="${c.line}"/>
<rect x="12" y="12" width="32" height="32" rx="9" fill="${c.ink}"/>
<path d="M21 33V23l7 6 7-6v10" fill="none" stroke="${c.fill}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<g font-family="-apple-system,BlinkMacSystemFont,Inter,Helvetica,Arial,sans-serif">
<text x="55" y="23" font-size="11" fill="${c.muted}">${small}</text>
<text x="55" y="41" font-size="16" font-weight="600" fill="${c.ink}">${large}</text>
</g></svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
