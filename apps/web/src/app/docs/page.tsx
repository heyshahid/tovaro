import { Article } from "@/components/Site";
export const metadata = {
  title: "Documentation",
  alternates: { canonical: "/docs" },
};
export default function Page() {
  return (
    <Article
      title="Documentation"
      sections={[
        "Local setup|Install Python 3.13 and Node 22 or later. Clone the repository and copy the example settings into your deployment environment. From apps/api install requirements.txt in a virtual environment, run alembic upgrade head, then uvicorn app.main:app. Start python -m app.worker separately.",
        "Web|In apps/web run npm ci and npm run dev. Set API_URL to the backend origin for same-origin routing. Set APP_URL and NEXT_PUBLIC_SITE_URL to the public web origin.",
        "Docker|Set the database password and application secrets described in the environment reference. Run docker compose up --build from the repository root. Keep the database volume and back it up before upgrades.",
        "OAuth|Register each provider with the public HTTPS origin. Use /api/v1/auth/oauth/google and /api/v1/auth/oauth/github as login callbacks. Enable YouTube Data API and configure /api/v1/connections/youtube/callback separately. Set the corresponding client IDs and secrets on the API.",
        "Desktop|Build the local Windows agent and pair it with a short-lived code from Studio.",
      ]}
    ></Article>
  );
}
