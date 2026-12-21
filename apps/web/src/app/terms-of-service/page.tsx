import { Article } from "@/components/Site";
export const metadata = {
  title: "Terms of service",
  alternates: { canonical: "/terms-of-service" },
};
export default function Page() {
  return (
    <Article
      title="Terms of service"
      sections={[
        "Your account|Use an accurate email, secure your credentials and connect only accounts you are authorized to manage. Owners control membership and are responsible for team access.",
        "Acceptable use|Respect copyright, privacy, provider terms and recipient communication preferences. Do not send unsolicited bulk messages, bypass limits or automate devices without consent.",
        "Content and OAuth|You retain rights to your content and grant permission to process it for the actions you request. Review AI output before approval. Provider access depends on granted scopes and may be revoked.",
        "Subscriptions|Paid plans renew monthly until cancelled through Billing. Review the amount and renewal terms at checkout. Self-hosting is subject to the MIT license.",
        "Ending service|Access may be suspended for misuse. Cancel paid plans before requesting deletion. Retention and third-party processing are described in the privacy policy.",
      ]}
    ></Article>
  );
}
