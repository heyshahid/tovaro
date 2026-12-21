import { Article } from "@/components/Site";
export default function Missing() {
  return (
    <Article
      title="Page not found"
      sections={[
        "Check the address|Use the navigation above to find your workspace or documentation.",
      ]}
    />
  );
}
