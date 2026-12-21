import { Article } from "@/components/Site";
export const metadata = {
  title: "Open source",
  alternates: { canonical: "/open-source" },
};
export default function Page() {
  return (
    <Article
      title="Open source"
      sections={[
        "MIT licensed|Run Tovaro on your own infrastructure, modify the code and distribute copies with the copyright and permission notice. Third-party APIs have their own terms and fees.",
        "Contributing|Fork the repository, work on a feature branch and run the migration, API and web checks in the README. Exclude local credentials from every change.",
      ]}
    ></Article>
  );
}
