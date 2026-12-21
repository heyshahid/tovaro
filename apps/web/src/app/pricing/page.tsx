import { Article } from "@/components/Site";
export const metadata = {
  title: "Plans and pricing",
  alternates: { canonical: "/pricing" },
};
export default function Page() {
  return (
    <Article
      title="Plans and pricing"
      sections={[
        "Self-hosted · $0|Approve up to 30 posts per rolling 30 days. Run the core workspace on your own server. You provide infrastructure and external service accounts.",
        "Cloud Pro · $29/month|Approve up to 500 posts per rolling 30 days. Manage your subscription from Account → Billing.",
        "Agency White-Label · $79/month|Approve up to 3,000 posts per rolling 30 days. Share published content in a branded client portal and invite scoped client accounts.",
      ]}
    ></Article>
  );
}
