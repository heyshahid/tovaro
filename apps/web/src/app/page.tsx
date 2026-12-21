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
import { Header, Preview, Resources } from "@/components/Site";
import { KlyntLogo } from "@/components/KlyntLogo";

const WHO_ITS_FOR = [
  {
    icon: Users,
    title: "Creators",
    desc: "Turn a transcript into scripts for Shorts and Reels and drafts for social posts.",
    bullets: [
      "Create from a transcript",
      "Schedule weekly slots",
      "Review before scheduling",
    ],
  },
  {
    icon: Building2,
    title: "Agencies",
    desc: "Manage every client brand, inbox, and approval workflow in one calm workspace.",
    bullets: [
      "Isolated client workspaces",
      "Role-based team access",
      "Owner audit logs",
    ],
  },
  {
    icon: Briefcase,
    title: "B2B Sales Teams",
    desc: "Check lead addresses, manage opt-outs and track replies through your mail provider.",
    bullets: [
      "Lead verification & stages",
      "SEO & GEO visibility",
      "Unified reply inbox",
    ],
  },
];

const SPOTLIGHTS = [
  {
    num: "01",
    title: "Social & Repurpose Hub",
    desc: "Draft and review tailored copy for YouTube Shorts, Instagram Reels, TikTok, LinkedIn, and Facebook.",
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
    desc: "Check public pages, compare connected ad data and verify contacts before outreach.",
    icon: Send,
    tag: "Growth",
  },
  {
    num: "04",
    title: "Windows Voice + Screen Assistant",
    desc: "Approve time checks and local screen captures by voice or text. Stop the assistant locally or revoke access from Studio.",
    icon: Monitor,
    tag: "Desktop",
  },
];

const PLANS = [
  {
    name: "Self-Hosted Open Source",
    price: "$0",
    period: "Forever",
    desc: "Run the full core platform on your own server with MIT licensing.",
    features: [
      "Unlimited workspaces",
      "SQLite / PostgreSQL",
      "Windows Desktop Assistant",
      "30 approvals per 30 days",
    ],
    cta: "Start Free",
    href: "/signup",
    primary: false,
  },
  {
    name: "Cloud Pro",
    price: "$29",
    period: "/mo",
    desc: "Approve up to 500 posts per rolling 30 days in each subscribed workspace.",
    features: [
      "Everything in Open Source",
      "Higher publishing quota",
      "Scheduled workflows",
      "Email support",
    ],
    cta: "Choose Pro",
    href: "/account/billing",
    primary: true,
  },
  {
    name: "Agency White-Label",
    price: "$79",
    period: "/mo",
    desc: "Share published posts in a branded client portal. Approve up to 3,000 posts per rolling 30 days.",
    features: [
      "Everything in Cloud Pro",
      "Client portal roles",
      "Custom branding",
      "Scoped client access",
    ],
    cta: "Choose Agency",
    href: "/account/billing",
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
    a: "YouTube read access uses OAuth when configured. Drafts can target Shorts, Reels, TikTok, LinkedIn, Facebook and X. Posting and inbox delivery require a separate connected provider.",
  },
  {
    q: "How is my data protected?",
    a: "We encrypt service tokens and model keys, use HttpOnly session cookies and check workspace membership on the server. Review OAuth access and remove unused connections in your dashboard.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <Header />

      {/* Hero Section */}
      <section className="bg-[var(--panel)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-6 pt-16 pb-16 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {[
              "Platform drafts",
              "Unified Client Inbox",
              "Automated Workflows",
            ].map((pillar) => (
              <span
                key={pillar}
                className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--active-nav)] text-[var(--accent)] border border-indigo-200 text-xs font-medium"
              >
                {pillar}
              </span>
            ))}
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[var(--text)] max-w-4xl mx-auto leading-tight">
            One calm workspace for your socials, inbox, and growth.
          </h1>
          <p className="text-base text-[var(--muted)] max-w-2xl mx-auto mt-4">
            Prepare channel-specific drafts, assign conversations and review
            scheduled work together.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent)] text-white text-sm font-medium shadow-sm transition"
            >
              Start Free — No Card Needed
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-slate-50 transition"
            >
              Open Live Dashboard
              <ArrowRight size={15} />
            </Link>
          </div>

          <Preview />
        </div>
      </section>

      {/* Section 01: Who It's For */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-semibold text-[var(--text)]">
            Who It&apos;s For
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Built for teams that publish, reply, and grow across multiple
            channels.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WHO_ITS_FOR.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[0_4px_20px_rgba(15,23,42,0.04)] space-y-4"
              >
                <span className="w-10 h-10 rounded-xl bg-[var(--active-nav)] text-[var(--accent)] flex items-center justify-center">
                  <Icon size={20} strokeWidth={1.8} />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--muted)] mt-1">
                    {item.desc}
                  </p>
                </div>
                <ul className="space-y-1.5 text-xs text-[var(--muted)]">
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
      <section
        id="modules"
        className="bg-[var(--panel)] border-y border-[var(--border)] py-16"
      >
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-[var(--text)]">
              Everything in One Workspace
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SPOTLIGHTS.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--bg)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--accent)]">
                      {s.num} · {s.tag}
                    </span>
                    <Icon size={18} className="text-[var(--muted)]" />
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text)]">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[var(--muted)]">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 03: Pricing Plans */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-semibold text-[var(--text)]">
            Simple, Transparent Pricing
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Self-host for free forever, or let us manage the cloud for you.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`p-6 rounded-2xl border bg-[var(--panel)] shadow-[0_4px_20px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-6 ${
                plan.primary
                  ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
                  : "border-[var(--border)]"
              }`}
            >
              <div className="space-y-3">
                <div className="text-sm font-semibold text-[var(--text)]">
                  {plan.name}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold text-[var(--text)]">
                    {plan.price}
                  </span>
                  <span className="text-xs text-[var(--muted)]">
                    {plan.period}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)]">{plan.desc}</p>
                <ul className="space-y-2 pt-2 text-xs text-[var(--muted)]">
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
                    ? "bg-[var(--accent)] hover:bg-[var(--accent)] text-white"
                    : "border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-slate-50"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Section 04: FAQ + Final CTA */}
      <section className="bg-[var(--panel)] border-t border-[var(--border)] py-16">
        <div className="max-w-3xl mx-auto px-6 space-y-4">
          <h2 className="text-2xl font-semibold text-[var(--text)] text-center mb-6">
            Frequently Asked Questions
          </h2>
          {FAQS.map((faq, idx) => (
            <div
              key={faq.q}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            >
              <button
                type="button"
                aria-expanded={openFaq === idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-medium text-[var(--text)]"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={16}
                  className={`transition ${openFaq === idx ? "rotate-180" : ""}`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs text-[var(--muted)]">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="paper">
        <h2>Documentation and downloads</h2>
        <Resources />
      </section>
      {/* 4-Column Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-10 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-xs text-[var(--muted)]">
          <div>
            <div className="mb-2">
              <KlyntLogo />
            </div>
            <p>
              Manage every inbox, campaign, and workflow in one calm workspace.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--text)] mb-2">Product</div>
            <div>
              <a href="/modules" className="hover:text-[var(--text)]">
                Modules
              </a>
            </div>
            <div>
              <a href="/pricing" className="hover:text-[var(--text)]">
                Pricing
              </a>
            </div>
            <div>
              <Link href="/dashboard" className="hover:text-[var(--text)]">
                Dashboard
              </Link>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--text)] mb-2">Account</div>
            <div>
              <Link href="/signin" className="hover:text-[var(--text)]">
                Log in
              </Link>
            </div>
            <div>
              <Link href="/signup" className="hover:text-[var(--text)]">
                Start Free
              </Link>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--text)] mb-2">Legal</div>
            <div>
              <Link href="/privacy-policy" className="hover:text-[var(--text)]">
                Privacy Policy
              </Link>
            </div>
            <div>
              <Link
                href="/terms-of-service"
                className="hover:text-[var(--text)]"
              >
                Terms of Service
              </Link>
            </div>
            <div>
              <Link href="/data-deletion" className="hover:text-[var(--text)]">
                Data Deletion
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
