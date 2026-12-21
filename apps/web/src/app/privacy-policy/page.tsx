import { Article } from "@/components/Site";
export const metadata = {
  title: "Privacy policy",
  alternates: { canonical: "/privacy-policy" },
};
export default function Page() {
  return (
    <Article
      title="Privacy policy"
      sections={[
        "Data we handle|Tovaro stores your profile, session records, workspace membership, connected accounts, submitted content, contacts, messages and action history. We use these to operate the workspace and investigate failures. We do not sell personal data.",
        "OAuth consent|Google and GitHub supply identity and verified email for login or linking. YouTube read access is separate. Connected service tokens and model keys are encrypted at rest. Remove a connection in the dashboard or revoke access at the provider.",
        "Processors|Configured AI, publishing, email and hosting providers receive the content needed for requested actions. Stripe handles payment details. Review your deployment and provider policies before submitting confidential data.",
        "Retention and rights|Workspace records persist until removed by the owner. Account deletion removes your profile and owned workspaces. Shared records in other workspaces, provider records, backups and billing records can have separate retention periods. Contact the operator for access, correction, export or deletion.",
      ]}
    ></Article>
  );
}
