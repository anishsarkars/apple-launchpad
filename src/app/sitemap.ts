import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { getCollections, getDevelopers, getSitemapApps } from "@/lib/db";
import { getSiteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();
  const baseUrl = getSiteUrl();

  const staticRoutes = [
    "",
    "/launches",
    "/launches/upcoming",
    "/directory",
    "/categories",
    "/collections",
    "/developers",
    "/submit",
    "/about",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const apps = (await getSitemapApps()).map((app) => ({
    url: `${baseUrl}/apps/${app.slug}`,
    lastModified: new Date(app.updated_at),
  }));

  const developers = (await getDevelopers()).map((dev) => ({
    url: `${baseUrl}/developers/${dev.slug}`,
    lastModified: new Date(dev.updatedAt),
  }));

  const collections = (await getCollections())
    .filter((c) => c.isPublic)
    .map((col) => ({
      url: `${baseUrl}/collections/${col.slug}`,
      lastModified: new Date(col.updatedAt),
    }));

  return [...staticRoutes, ...apps, ...developers, ...collections];
}
