import Link from "next/link";
import {
  Repeat,
  Share2,
  Inbox,
  Send,
  Search,
  Monitor,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { COPY } from "@/lib/copy";

const FEATURES = [
  {
    icon: Repeat,
    title: "Auto-Repurpose Workflows",
    desc: "Connect one source like YouTube or Google Drive and automatically distribute to Reels, Shorts, TikTok, and LinkedIn.",
    badge: "Workflows",
    badgeCls: "bg-indigo-50 text-indigo-700",
  },
  {
    icon: Share2,
    title: "Multi-Account Social Hub",
    desc: "Manage unlimited brand workspaces, pages, and channels from a single Notion-style command center.",
    badge: "Social",
    badgeCls: "bg-rose-50 text-rose-700",
  },
  {
    icon: Inbox,
    title: "Unified Inbox",
    desc: "Read and reply to DMs and comments across all connected platforms without switching tabs.",
    badge: "Inbox",
    badgeCls: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: Send,
    title: "AI Sales & Outreach",
    desc: "Verify leads, run personalized outreach sequences, and track replies in one pipeline.",
    badge: "Outreach",
    badgeCls: "bg-amber-50 text-amber-700",
  },
  {
    icon: Search,
    title: "SEO & GEO Visibility",
    desc: "Audit domains, track target keywords, and monitor how your brand appears in AI answer engines.",
    badge: "SEO / GEO",
    badgeCls: "bg-sky-50 text-sky-700",
  },
  {
    icon: Monitor,
    title: "Windows Desktop Agent",
    desc: "Built-in voice and screen assistant with safety confirmations and emergency stop.",
    badge: "Desktop",
    badgeCls: "bg-slate-100 text-slate-700",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-base">
            <span className="w-7 h-7 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center text-xs font-bold">
              A
            </span>
            <span>{COPY.appName}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#475569]">
            <a href="#features" className="hover:text-[#0F172A]">Features</a>
            <a href="#workflow" className="hover:text-[#0F172A]">Workflows</a>
            <Link href="/dashboard" className="hover:text-[#0F172A]">Dashboard</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition shadow-sm"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-14 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium mb-6">
          <CheckCircle2 size={14} />
          1 Source → 6 Platforms Auto-Published
        </span>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[#0F172A] max-w-3xl mx-auto leading-tight">
          1 Video. Every Platform. Zero Manual Work.
        </h1>
        <p className="text-base text-[#475569] max-w-2xl mx-auto mt-4">
          {COPY.appName} unifies multi-account social publishing, Repurpose.io-style workflows, unified inbox, SEO/GEO, and AI outreach in one workspace.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium shadow-sm transition"
          >
            Start Free
            <ArrowRight size={16} />
          </Link>
          <Link
            href="/dashboard"
            className="px-6 py-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition"
          >
            Open Dashboard
          </Link>
        </div>

        {/* Visual Flow Card */}
        <div
          id="workflow"
          className="mt-12 p-6 rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] max-w-4xl mx-auto"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] mb-3">
            Auto-Distribution & Workflow Hub
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium">
            <span className="px-3 py-1.5 rounded-full bg-[#FF0000]/10 text-[#FF0000] border border-[#FF0000]/20">
              YouTube Source
            </span>
            <span className="text-[#94A3B8]">→</span>
            <span className="px-3 py-1.5 rounded-full bg-[#E1306C]/10 text-[#E1306C] border border-[#E1306C]/20">
              Instagram Reels
            </span>
            <span className="px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-700 border border-cyan-500/20">
              TikTok
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#0A66C2]/10 text-[#0A66C2] border border-[#0A66C2]/20">
              LinkedIn
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#1877F2]/10 text-[#1877F2] border border-[#1877F2]/20">
              Facebook Reels
            </span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-12 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${f.badgeCls}`}>
                    {f.badge}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#0F172A]">{f.title}</h3>
                <p className="text-sm text-[#475569]">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569]">
          <span>{COPY.appName}</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-[#0F172A]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#0F172A]">Terms of Service</Link>
            <Link href="/data-deletion" className="hover:text-[#0F172A]">Data Deletion</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
