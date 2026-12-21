import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/login", destination: "/signin", permanent: true }];
  },
  async rewrites() {
    const base = process.env.API_URL || "http://localhost:8000";
    return ["/api/:path*", "/health"].map((source) => ({
      source,
      destination: base + source,
    }));
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
