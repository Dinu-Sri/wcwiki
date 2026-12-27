import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

  return {
    // One rule for all: a crawler with a rule of its own would ignore the closed parts below.
    // Which AI crawlers may come in is set at Cloudflare.
    rules: [
      {
        userAgent: "*",
        // Networks that show link previews follow these rules too.
        allow: ["/", "/api/og", "/api/artists/*/card"],
        disallow: ["/api/", "/admin/", "/dashboard/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: new URL(baseUrl).host,
  };
}
