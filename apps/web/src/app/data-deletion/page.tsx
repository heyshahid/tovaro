import { Article, Recovery } from "@/components/Site";
export const metadata = {
  title: "Delete your data",
  alternates: { canonical: "/data-deletion" },
};
export default function Page() {
  return (
    <Article
      title="Delete your data"
      sections={[
        "Disconnect a service|Open Dashboard → Connections and disconnect the provider. You can also remove access in its security settings.",
        "Delete your account|Sign in and request a confirmation email below. Confirm within 15 minutes in the same signed-in account. This permanently deletes owned workspaces for all members, including contacts and queued work. Cancel active plans first.",
        "Other records|Messages shared in workspaces you do not own may remain with their owners. For separate provider, backup or manual deletion requests, email support with your account address. Never send passwords or tokens.",
      ]}
    >
      <Recovery mode="data-deletion" />
    </Article>
  );
}
