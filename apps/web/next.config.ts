import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/register", destination: "/signup", permanent: false },
      { source: "/login", destination: "/signin", permanent: true },
    ];
  },
  async rewrites() {
    // Vercel routes requests to the Python service before Next.js.
    if (process.env.VERCEL === "1") return [];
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
