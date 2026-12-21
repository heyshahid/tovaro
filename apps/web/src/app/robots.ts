export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: [
        "/api/",
        "/dashboard",
        "/account",
        "/studio",
        "/client-portal",
        "/onboarding",
        "/reset-password",
        "/verify-email",
      ],
    },
    sitemap:
      (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") +
      "/sitemap.xml",
  };
}
