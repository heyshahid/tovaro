import { COPY } from "@/lib/copy";

export default function DataDeletionPage() {
  return (
    <main className="min-h-screen bg-[#0A0A0F] text-[#F4F4F6] px-8 py-12 max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">Data Deletion Instructions — {COPY.appName}</h1>
      <p className="text-sm text-[#9BA0AA]">
        To disconnect a platform and delete all stored OAuth tokens from {COPY.appName}, open Connections in your workspace and click Disconnect. This revokes the token with the provider and deletes it locally.
      </p>
    </main>
  );
}
