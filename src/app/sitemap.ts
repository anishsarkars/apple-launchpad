import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { getCollections, getDevelopers, queryDirectory } from "@/lib/db";
import { getSiteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();
  const baseUrl = getSiteUrl();

  const staticRoutes = [
    "",
    "/directory",
    "/categories",
    "/collections",
    "/developers",
    "/search",
    "/submit",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const apps = queryDirectory({ pageSize: 100 }).items.map((app) => ({
    url: `${baseUrl}/apps/${app.slug}`,
    lastModified: new Date(app.publishedAt || app.createdAt),
  }));

  const developers = getDevelopers().map((dev) => ({
    url: `${baseUrl}/developers/${dev.slug}`,
    lastModified: new Date(dev.updatedAt),
  }));

  const collections = getCollections()
    .filter((c) => c.isPublic)
    .map((col) => ({
      url: `${baseUrl}/collections/${col.slug}`,
      lastModified: new Date(col.updatedAt),
    }));

  return [...staticRoutes, ...apps, ...developers, ...collections];
}
