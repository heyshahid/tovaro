import { Article } from "@/components/Site";
export const metadata = {
  title: "How it works",
  alternates: { canonical: "/how-it-works" },
};
export default function Page() {
  return (
    <Article
      title="How it works"
      sections={[
        "01   Create a workspace|Sign up, verify your email and invite the people who work on the same brand.",
        "02   Configure services|Connect YouTube for read access and configure a model in Dashboard → Workflows. Set up external delivery in the deployment environment.",
        "03   Draft and review|Open Studio, supply your source and select the variants worth publishing. Edit each draft and choose a time.",
        "04   Follow delivery|Review the calendar, worker status and inbox. If delivery is unavailable, check adapter configuration before retrying.",
      ]}
    ></Article>
  );
}
