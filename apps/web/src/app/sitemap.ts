export default function sitemap() {
  return [
    "",
    "modules",
    "how-it-works",
    "open-source",
    "pricing",
    "docs",
    "download",
    "privacy-policy",
    "terms-of-service",
    "data-deletion",
  ].map((path) => ({
    url:
      (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") +
      "/" +
      path,
  }));
}
