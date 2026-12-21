import { Article, Recovery } from "@/components/Site";
export default function Page() {
  return (
    <Article title="forgot password" sections={[]}>
      <Recovery mode="forgot-password" />
    </Article>
  );
}
