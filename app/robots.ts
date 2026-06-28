import type { MetadataRoute } from "next";

/**
 * robots.ts — controls crawler access to KairoKey pages.
 * Private routes (/api, /admin, /dashboard, /settings, /onboarding) are disallowed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard",
          "/settings",
          "/onboarding",
          "/test", // allow indexing of /test but not session data
        ],
      },
    ],
    sitemap: "https://kairokey.app/sitemap.xml",
    host: "https://kairokey.app",
  };
}
