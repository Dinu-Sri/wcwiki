import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  // Send every page's title, canonical link and card tags in the head. Next.js may otherwise add them
  // to the body later, where crawlers that run no scripts do not look.
  htmlLimitedBots: /.*/,
  eslint: { ignoreDuringBuilds: true },
  // PDFKit reads its own files, and the fonts are read when a card or PDF is made.
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: { "/api/artists/*/*": ["./assets/fonts/*.ttf"] },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "images.wcwiki.org",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: "/api/uploads/:path*",
      },
    ];
  },
};

export default withNextIntl(nextConfig);
