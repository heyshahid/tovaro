import { Article } from "@/components/Site";
export const metadata = {
  title: "Modules",
  alternates: { canonical: "/modules" },
};
export default function Page() {
  return (
    <Article
      title="Modules"
      sections={[
        "Social & Repurpose Hub|Turn a brief or transcript into editable platform drafts. Review each one before scheduling it. Delivery depends on your configured publishing adapter.",
        "Smart Inbox|Group incoming comments and messages by thread, assign a teammate and review a suggested response.",
        "Sales and search|Import leads, check mail domains and audit public pages. Only verified contacts can enter the sending queue.",
        "Windows Assistant|Pair a Windows computer and approve restricted actions locally.",
      ]}
    ></Article>
  );
}
