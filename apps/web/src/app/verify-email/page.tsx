import { Article, Recovery } from "@/components/Site";
export default function Page() {
  return (
    <Article title="verify email" sections={[]}>
      <Recovery mode="verify-email" />
    </Article>
  );
}
