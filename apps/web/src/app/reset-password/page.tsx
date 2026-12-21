import { Article, Recovery } from "@/components/Site";
export default function Page() {
  return (
    <Article title="reset password" sections={[]}>
      <Recovery mode="reset-password" />
    </Article>
  );
}
