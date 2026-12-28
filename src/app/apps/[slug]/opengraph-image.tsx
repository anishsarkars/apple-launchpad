import { readFile } from "node:fs/promises";
import path from "node:path";
import { io } from "next/cache";
import { getAppBySlug } from "@/lib/db";
import { renderShareImage, SHARE_IMAGE_SIZE } from "@/lib/share-image";

export const alt = "App on Launchpad";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

/**
 * The icon as a data URL. Makers can enter any address as their icon, so the
 * server only reads from our own storage and the sample apps, never elsewhere.
 */
async function loadIcon(url: string): Promise<string | null> {
  try {
    if (/^\/seed\/[\w-]+\.svg$/.test(url)) {
      const svg = await readFile(path.join(process.cwd(), "public/seed", path.basename(url)));
      return `data:image/svg+xml;base64,${svg.toString("base64")}`;
    }
    const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!storage || new URL(url).origin !== new URL(storage).origin) return null;
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    });
    const type = res.headers.get("content-type") ?? "";
    // The renderer cannot read WebP; those apps get a picture without the icon.
    if (!res.ok || !/^image\/(png|jpeg)$/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) return new Response("Not found", { status: 404 });
  return renderShareImage({
    label: app.category.name,
    title: app.name,
    text: app.tagline,
    icon: await loadIcon(app.iconUrl),
  });
}
