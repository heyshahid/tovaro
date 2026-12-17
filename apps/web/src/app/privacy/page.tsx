import { COPY } from "@/lib/copy";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#0A0A0F] text-[#F4F4F6] px-8 py-12 max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">Privacy Policy — {COPY.appName}</h1>
      <p className="text-sm text-[#9BA0AA]">
        {COPY.appName} only accesses connected social media and cloud accounts using official OAuth 2.0 tokens authorized by you. Access and refresh tokens are encrypted at rest using Fernet.
      </p>
      <p className="text-sm text-[#9BA0AA]">
        We never sell your data or store your platform passwords. You can disconnect any account at any time to revoke tokens and delete them locally.
      </p>
    </main>
  );
}
