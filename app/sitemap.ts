import type { MetadataRoute } from "next";

const publicRoutes = [
  "/",
  "/about",
  "/projects",
  "/events",
  "/contribute",
  "/team",
  "/community",
  "/achievements",
  "/leaderboard",
  "/sponsors",
  "/announcements",
  "/contact",
  "/join",
  "/recruitment",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const rawOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  let origin = "http://localhost:3000";
  if (rawOrigin) {
    try {
      origin = new URL(rawOrigin).origin;
    } catch {
      origin = "http://localhost:3000";
    }
  }

  return publicRoutes.map((route) => ({
    url: `${origin}${route}`,
    changeFrequency: route === "/" || route === "/projects" || route === "/events" ? "daily" : "weekly",
    priority: route === "/" ? 1 : route === "/projects" || route === "/contribute" || route === "/events" ? 0.8 : 0.6,
  }));
}
