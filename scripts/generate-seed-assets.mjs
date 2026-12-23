import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "seed");
fs.mkdirSync(outDir, { recursive: true });

const apps = [
  {
    slug: "raycast",
    name: "Raycast",
    mark: "R",
    bg1: "#FF6363",
    bg2: "#D92D20",
    accent: "#FFFFFF",
    subtitle: "The launcher your Mac deserves.",
    platform: "macOS",
    darkCard: true,
  },
  {
    slug: "things-3",
    name: "Things 3",
    mark: "✓",
    bg1: "#3B82F6",
    bg2: "#1D4ED8",
    accent: "#FFFFFF",
    subtitle: "Get things done across Apple devices.",
    platform: "Mac · iPhone · iPad",
    darkCard: false,
  },
  {
    slug: "craft",
    name: "Craft",
    mark: "C",
    bg1: "#18181B",
    bg2: "#3F3F46",
    accent: "#F4F4F5",
    subtitle: "Structured documents &amp; notes.",
    platform: "Mac · iPhone · iPad",
    darkCard: false,
  },
  {
    slug: "nova",
    name: "Nova",
    mark: "✦",
    bg1: "#2563EB",
    bg2: "#4F46E5",
    accent: "#FFFFFF",
    subtitle: "Panic's native code editor for Mac.",
    platform: "macOS",
    darkCard: true,
  },
  {
    slug: "halide-mark-ii",
    name: "Halide Mark II",
    mark: "◎",
    bg1: "#111827",
    bg2: "#1F2937",
    accent: "#F59E0B",
    subtitle: "Manual camera &amp; RAW capture.",
    platform: "iPhone · iPad",
    darkCard: true,
  },
  {
    slug: "flighty",
    name: "Flighty",
    mark: "✈",
    bg1: "#0284C7",
    bg2: "#0369A1",
    accent: "#FFFFFF",
    subtitle: "Real-time flight tracking &amp; delays.",
    platform: "iPhone · iPad · Mac",
    darkCard: false,
  },
  {
    slug: "ivory",
    name: "Ivory",
    mark: "Iv",
    bg1: "#6366F1",
    bg2: "#4338CA",
    accent: "#FFFFFF",
    subtitle: "Crafted Mastodon client by Tapbots.",
    platform: "iPhone · iPad · Mac",
    darkCard: true,
  },
  {
    slug: "iina",
    name: "IINA",
    mark: "▶",
    bg1: "#0F172A",
    bg2: "#334155",
    accent: "#38BDF8",
    subtitle: "Modern open-source Mac media player.",
    platform: "macOS",
    darkCard: false,
  },
  {
    slug: "netnewswire",
    name: "NetNewsWire",
    mark: "ツ",
    bg1: "#EA580C",
    bg2: "#C2410C",
    accent: "#FFFFFF",
    subtitle: "Fast, private RSS reader for Apple.",
    platform: "Mac · iPhone · iPad",
    darkCard: false,
  },
  {
    slug: "linearity-curve",
    name: "Linearity Curve",
    mark: "Lc",
    bg1: "#F97316",
    bg2: "#DB2777",
    accent: "#FFFFFF",
    subtitle: "Precision vector graphic design.",
    platform: "Mac · iPad · iPhone",
    darkCard: true,
  },
  {
    slug: "bear",
    name: "Bear",
    mark: "B",
    bg1: "#EF4444",
    bg2: "#B91C1C",
    accent: "#FFFFFF",
    subtitle: "Clean Markdown notes with iCloud sync.",
    platform: "Mac · iPhone · iPad",
    darkCard: false,
  },
  {
    slug: "little-snitch",
    name: "Little Snitch",
    mark: "LS",
    bg1: "#0D9488",
    bg2: "#115E59",
    accent: "#FFFFFF",
    subtitle: "See every outgoing Mac connection.",
    platform: "macOS",
    darkCard: true,
  },
  {
    slug: "copilot-money",
    name: "Copilot Money",
    mark: "$",
    bg1: "#18181B",
    bg2: "#27272A",
    accent: "#34D399",
    subtitle: "Personal finance for Apple devices.",
    platform: "iPhone · iPad · Mac",
    darkCard: true,
  },
  {
    slug: "macwhisper",
    name: "MacWhisper",
    mark: "W",
    bg1: "#475569",
    bg2: "#1E293B",
    accent: "#F8FAFC",
    subtitle: "Local on-device audio transcription.",
    platform: "macOS",
    darkCard: false,
  },
];

for (const app of apps) {
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="none">
  <defs>
    <linearGradient id="g-${app.slug}" x1="0" y1="0" x2="256" y2="256" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${app.bg1}" />
      <stop offset="100%" stop-color="${app.bg2}" />
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="240" height="240" rx="54" fill="url(#g-${app.slug})" />
  <rect x="8.5" y="8.5" width="239" height="239" rx="53.5" stroke="rgba(255,255,255,0.22)" />
  <text x="128" y="148" text-anchor="middle" fill="${app.accent}" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="96" font-weight="600" letter-spacing="-3">${app.mark}</text>
</svg>`;

  const previewSvg = app.darkCard
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800" fill="none">
  <defs>
    <radialGradient id="bg-${app.slug}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(260 180) rotate(25) scale(1100 720)">
      <stop offset="0%" stop-color="${app.bg2}" stop-opacity="0.55"/>
      <stop offset="65%" stop-color="#111116"/>
      <stop offset="100%" stop-color="#0A0A0D"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#bg-${app.slug})"/>
  <rect x="78" y="88" width="72" height="72" rx="18" fill="${app.bg1}"/>
  <text x="114" y="135" text-anchor="middle" fill="${app.accent}" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="34" font-weight="700">${app.mark}</text>
  <text x="170" y="133" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="28" font-weight="600">${app.name}</text>
  <text x="78" y="290" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="54" font-weight="700" letter-spacing="-1.5">${app.subtitle}</text>
  <text x="78" y="346" fill="#A1A1AA" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="22">${app.platform} · Demo preview</text>
  <rect x="650" y="365" width="660" height="470" rx="18" fill="#FFFFFF" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
  <rect x="650" y="365" width="660" height="44" rx="18" fill="#F4F4F5"/>
  <circle cx="682" cy="387" r="6" fill="#EF4444"/>
  <circle cx="702" cy="387" r="6" fill="#F59E0B"/>
  <circle cx="722" cy="387" r="6" fill="#10B981"/>
  <rect x="676" y="432" width="180" height="360" rx="10" fill="#FAFAFA" stroke="#E4E4E7"/>
  <rect x="876" y="432" width="400" height="160" rx="10" fill="#FAFAFA" stroke="#E4E4E7"/>
  <rect x="876" y="612" width="400" height="180" rx="10" fill="#FAFAFA" stroke="#E4E4E7"/>
</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800" fill="none">
  <rect width="1280" height="800" fill="#F4F4F2"/>
  <rect x="572" y="48" width="44" height="44" rx="11" fill="${app.bg1}"/>
  <text x="594" y="79" text-anchor="middle" fill="${app.accent}" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="20" font-weight="700">${app.mark}</text>
  <text x="630" y="79" fill="#111111" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="24" font-weight="600">${app.name}</text>
  <text x="640" y="176" text-anchor="middle" fill="#111111" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="48" font-weight="700" letter-spacing="-1.2">${app.subtitle}</text>
  <text x="640" y="220" text-anchor="middle" fill="#71717A" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="20">${app.platform} · Demo preview — illustrative layout</text>
  <rect x="550" y="256" width="180" height="46" rx="23" fill="#111111"/>
  <text x="640" y="285" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="16" font-weight="600">Explore ${app.name}</text>
  <rect x="140" y="346" width="1000" height="460" rx="20" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="2"/>
  <rect x="140" y="346" width="1000" height="44" rx="20" fill="#FAFAFA"/>
  <circle cx="174" cy="368" r="6" fill="#E4E4E7"/>
  <circle cx="196" cy="368" r="6" fill="#E4E4E7"/>
  <circle cx="218" cy="368" r="6" fill="#E4E4E7"/>
  <rect x="172" y="418" width="220" height="350" rx="12" fill="#FAFAFA" stroke="#EBEBEB"/>
  <rect x="416" y="418" width="692" height="160" rx="12" fill="#FAFAFA" stroke="#EBEBEB"/>
  <rect x="416" y="598" width="692" height="170" rx="12" fill="#FAFAFA" stroke="#EBEBEB"/>
</svg>`;

  fs.writeFileSync(path.join(outDir, `${app.slug}-icon.svg`), iconSvg, "utf8");
  fs.writeFileSync(
    path.join(outDir, `${app.slug}-preview.svg`),
    previewSvg,
    "utf8"
  );
}

console.log(`Generated ${apps.length * 2} seed SVG assets in public/seed`);
