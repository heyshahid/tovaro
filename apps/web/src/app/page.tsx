"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Users,
  Building2,
  Briefcase,
  Repeat,
  Inbox,
  Send,
  Monitor,
} from "lucide-react";
import { COPY } from "@/lib/copy";
import { KlyntLogo } from "@/components/KlyntLogo";

const WHO_ITS_FOR = [
  {
    icon: Users,
    title: "Creators",
    desc: "Turn one long-form video into Shorts, Reels, and posts across every channel.",
    bullets: ["Auto-repurpose from YouTube", "Schedule weekly slots", "Zero manual re-uploading"],
  },
  {
    icon: Building2,
    title: "Agencies",
    desc: "Manage every client brand, inbox, and approval workflow in one calm workspace.",
    bullets: ["Isolated client workspaces", "Role-based team access", "Owner audit logs"],
  },
  {
    icon: Briefcase,
    title: "B2B Sales Teams",
    desc: "Verify leads, run personalized email outreach, and track replies in one pipeline.",
    bullets: ["Lead verification & stages", "SEO & GEO visibility", "Unified reply inbox"],
  },
];

const SPOTLIGHTS = [
  {
    num: "01",
    title: "Social & Repurpose Hub",
    desc: "Post once. Show up everywhere. Connect your source channel and automatically distribute to YouTube Shorts, Instagram Reels, TikTok, LinkedIn, and Facebook.",
    icon: Repeat,
    tag: "Workflows",
  },
  {
    num: "02",
    title: "Unified Smart Inbox",
    desc: "Manage every DM and comment from one place. Filter unread conversations, assign teammates, and draft quick replies without switching tabs.",
    icon: Inbox,
    tag: "Inbox",
  },
  {
    num: "03",
    title: "Sales & SEO/GEO Suite",
    desc: "Track competitor ads, audit domain visibility, and run clean-room outreach campaigns with built-in verification.",
    icon: Send,
    tag: "Growth",
  },
  {
    num: "04",
    title: "Windows Voice + Screen Assistant",
    desc: "Control desktop workflows with voice or text commands, protected by safety confirmations and an instant emergency stop.",
    icon: Monitor,
    tag: "Desktop",
  },
];

const PLANS = [
  {
    name: "Self-Hosted Open Source",
    price: "$0",
    period: "Forever",
    desc: "Run the full core platform on your own server with MIT/Apache licensing.",
    features: ["Unlimited workspaces", "SQLite / PostgreSQL", "Windows Desktop Assistant", "Community adapters"],
    cta: "Start Free",
    href: "/signup",
    primary: false,
  },
  {
    name: "Cloud Pro",
    price: "$29",
    period: "/mo",
    desc: "Managed cloud hosting with automated background jobs and priority sync.",
    features: ["Everything in Open Source", "Managed OAuth & token refresh", "Scheduled workflows", "Email support"],
    cta: "Start Free",
    href: "/signup",
    primary: true,
  },
  {
    name: "Agency White-Label",
    price: "$79",
    period: "/mo",
    desc: "Custom domain, client portals, and multi-brand team permissions.",
    features: ["Everything in Cloud Pro", "Client portal roles", "Custom branding", "Dedicated onboarding"],
    cta: "Start Free",
    href: "/signup",
    primary: false,
  },
];

const FAQS = [
  {
    q: "Do I need a credit card to start?",
    a: "No. You can sign up for free or self-host the open-source edition at $0 forever.",
  },
  {
    q: "Which platforms are supported?",
    a: "YouTube is live with official OAuth 2.0 PKCE. Facebook, Instagram, TikTok, LinkedIn, X, Pinterest, WhatsApp, Google Drive, and Dropbox adapters are built into the plugin architecture.",
  },
  {
    q: "How is my data protected?",
    a: "All OAuth tokens and API keys are encrypted at rest with Fernet, sessions use HttpOnly cookies, and every workspace is strictly isolated.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <KlyntLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#475569]">
            <a href="#modules" className="hover:text-[#0F172A]">Modules</a>
            <a href="#how-it-works" className="hover:text-[#0F172A]">How It Works</a>
            <a href="#pricing" className="hover:text-[#0F172A]">Open Source</a>
            <a href="#pricing" className="hover:text-[#0F172A]">Pricing</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition shadow-sm"
            >
              Start Free
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 pt-16 pb-16 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {["Multi-Platform Publishing", "Unified Client Inbox", "Automated Workflows"].map((pillar) => (
              <span
                key={pillar}
                className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 text-[#4F46E5] border border-indigo-200 text-xs font-medium"
              >
                {pillar}
              </span>
            ))}
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[#0F172A] max-w-4xl mx-auto leading-tight">
            One calm workspace for your socials, inbox, and growth.
          </h1>
          <p className="text-base text-[#475569] max-w-2xl mx-auto mt-4">
            Publish content across every channel, reply to every message in one unified inbox, and automate repetitive desktop workflows.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium shadow-sm transition"
            >
              Start Free — No Card Needed
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition"
            >
              Open Live Dashboard
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Hero Visual Showcase */}
          <div
            id="how-it-works"
            className="mt-12 p-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-center text-left"
          >
            <div className="p-5 rounded-xl border border-[#E2E8F0] bg-white shadow-sm space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tovaro-animated.gif"
                alt="Tovaro Sync"
                className="h-12 w-auto object-contain rounded-lg"
              />
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4F46E5]">
                Input
              </div>
              <div className="text-sm font-semibold text-[#0F172A]">
                1 Content / Prompt
              </div>
              <div className="text-xs text-[#475569]">
                YouTube video, post, or campaign brief
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { name: "YouTube Shorts", stat: "1.2K views", cls: "bg-rose-50 text-rose-700 border-rose-200" },
                { name: "Instagram Reels", stat: "840 plays", cls: "bg-pink-50 text-pink-700 border-pink-200" },
                { name: "TikTok", stat: "2.4K views", cls: "bg-cyan-50 text-cyan-700 border-cyan-200" },
                { name: "LinkedIn", stat: "310 clicks", cls: "bg-blue-50 text-blue-700 border-blue-200" },
                { name: "Email Outreach", stat: "42 replies", cls: "bg-amber-50 text-amber-700 border-amber-200" },
                { name: "Desktop Assistant", stat: "Ready", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
              ].map((card) => (
                <div
                  key={card.name}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] bg-white shadow-sm"
                >
                  <span className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border ${card.cls}`}>
                    {card.name}
                  </span>
                  <div className="text-xs font-semibold text-[#0F172A] mt-2">
                    {card.stat}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 01: Who It's For */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-semibold text-[#0F172A]">Who It&apos;s For</h2>
          <p className="text-sm text-[#475569] mt-1">
            Built for teams that publish, reply, and grow across multiple channels.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WHO_ITS_FOR.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] space-y-4"
              >
                <span className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                  <Icon size={20} strokeWidth={1.8} />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A]">{item.title}</h3>
                  <p className="text-sm text-[#475569] mt-1">{item.desc}</p>
                </div>
                <ul className="space-y-1.5 text-xs text-[#475569]">
                  {item.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2">
                      <Check size={14} className="text-emerald-600 shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 02: Alternating Feature Spotlights */}
      <section id="modules" className="bg-white border-y border-[#E2E8F0] py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-[#0F172A]">Everything in One Workspace</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SPOTLIGHTS.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="p-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#4F46E5]">{s.num} · {s.tag}</span>
                    <Icon size={18} className="text-[#475569]" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#0F172A]">{s.title}</h3>
                  <p className="text-sm text-[#475569]">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 03: Pricing Plans */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-semibold text-[#0F172A]">Simple, Transparent Pricing</h2>
          <p className="text-sm text-[#475569] mt-1">
            Self-host for free forever, or let us manage the cloud for you.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`p-6 rounded-2xl border bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-6 ${
                plan.primary ? "border-[#4F46E5] ring-1 ring-[#4F46E5]" : "border-[#E2E8F0]"
              }`}
            >
              <div className="space-y-3">
                <div className="text-sm font-semibold text-[#0F172A]">{plan.name}</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold text-[#0F172A]">{plan.price}</span>
                  <span className="text-xs text-[#475569]">{plan.period}</span>
                </div>
                <p className="text-xs text-[#475569]">{plan.desc}</p>
                <ul className="space-y-2 pt-2 text-xs text-[#475569]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check size={14} className="text-emerald-600 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={plan.href}
                className={`w-full py-2.5 rounded-xl text-center text-sm font-medium transition ${
                  plan.primary
                    ? "bg-[#4F46E5] hover:bg-[#4338CA] text-white"
                    : "border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-slate-50"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Section 04: FAQ + Final CTA */}
      <section className="bg-white border-t border-[#E2E8F0] py-16">
        <div className="max-w-3xl mx-auto px-6 space-y-4">
          <h2 className="text-2xl font-semibold text-[#0F172A] text-center mb-6">
            Frequently Asked Questions
          </h2>
          {FAQS.map((faq, idx) => (
            <div key={faq.q} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-medium text-[#0F172A]"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={16}
                  className={`transition ${openFaq === idx ? "rotate-180" : ""}`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs text-[#475569]">{faq.a}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4-Column Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-10 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-xs text-[#475569]">
          <div>
            <div className="mb-2">
              <KlyntLogo />
            </div>
            <p>Manage every inbox, campaign, and workflow in one calm workspace.</p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[#0F172A] mb-2">Product</div>
            <div><a href="#modules" className="hover:text-[#0F172A]">Modules</a></div>
            <div><a href="#pricing" className="hover:text-[#0F172A]">Pricing</a></div>
            <div><Link href="/dashboard" className="hover:text-[#0F172A]">Dashboard</Link></div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[#0F172A] mb-2">Account</div>
            <div><Link href="/login" className="hover:text-[#0F172A]">Log in</Link></div>
            <div><Link href="/signup" className="hover:text-[#0F172A]">Start Free</Link></div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[#0F172A] mb-2">Legal</div>
            <div><Link href="/privacy" className="hover:text-[#0F172A]">Privacy Policy</Link></div>
            <div><Link href="/terms" className="hover:text-[#0F172A]">Terms of Service</Link></div>
            <div><Link href="/data-deletion" className="hover:text-[#0F172A]">Data Deletion</Link></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
