import Studio from "@/components/workspace/Studio";
export const metadata = { title: "Studio", robots: { index: false } };
export default function Page() {
  return <Studio endpoint="/api/v1/content-items" />;
}
