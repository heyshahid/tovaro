import { COPY } from "@/lib/copy";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#0A0A0F] text-[#F4F4F6] px-8 py-12 max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">Terms of Service — {COPY.appName}</h1>
      <p className="text-sm text-[#9BA0AA]">
        By using {COPY.appName}, you agree to connect only accounts you own or are authorized to manage, and to comply with each platform&apos;s official API terms of service.
      </p>
    </main>
  );
}
