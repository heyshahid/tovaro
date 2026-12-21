"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  PanelsTopLeft,
  Inbox,
  Sparkles,
  Menu,
  X,
  Check,
  Video,
  Building2,
  BriefcaseBusiness,
  Monitor,
  Layers,
  ChartNoAxesCombined,
  Code2,
  ChevronDown,
  MessageCircle,
  Send,
  Clock3,
  Play,
  AudioLines,
  CircleDashed,
  CircleDot,
  CircleCheck,
} from "lucide-react";
import { api } from "@/lib/api";

const wrap = "mx-auto w-full max-w-[1160px] px-5 sm:px-10";
const surface =
  "rounded-2xl border border-zinc-200 bg-white shadow-[0_2px_4px_#18181b05,0_8px_24px_#18181b03]";
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-[15px] font-semibold tracking-tight transition hover:-translate-y-0.5";
const dark = "bg-zinc-950 text-white shadow-md hover:bg-zinc-800";
const title =
  "text-[clamp(30px,4vw,45px)] leading-tight font-bold tracking-[-0.05em]";
const nav = [
  ["Modules", "#modules"],
  ["Solutions", "#solutions"],
  ["Pricing", "#pricing"],
  ["Docs", "/docs"],
  ["Download", "/download"],
];

function Brand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 text-[21px] font-bold tracking-[-.05em]"
    >
      <Image
        alt=""
        src="/tovaro-icon.png"
        width={32}
        height={32}
        className="rounded-xl"
      />
      Tovaro
    </Link>
  );
}
function Header() {
  const [open, setOpen] = useState(false);
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    const check = () =>
      api("/auth/me")
        .then(() => setSigned(true))
        .catch(() => setSigned(false));
    void check();
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  const links = nav.map(([name, path]) => (
    <Link
      key={name}
      href={path}
      onClick={() => setOpen(false)}
      className="py-2 text-zinc-600 hover:text-black"
    >
      {name}
    </Link>
  ));
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur-md">
      <div
        className={
          wrap +
          " flex h-[72px] items-center justify-between text-[14px] font-semibold"
        }
      >
        <Brand />
        <nav className="hidden gap-8 lg:flex">{links}</nav>
        <div className="flex items-center gap-3 sm:gap-6">
          {!signed && (
            <Link href="/signin" className="hidden sm:block">
              Sign in
            </Link>
          )}
          <Link
            className={dark + " rounded-xl px-4 py-3 text-[13px]"}
            href={signed ? "/dashboard" : "/register"}
          >
            {signed ? "Open Dashboard" : "Start free"}
          </Link>
          <button
            className="lg:hidden"
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="grid gap-2 border-t border-zinc-200 bg-white p-6 text-lg lg:hidden">
          {links}
          {!signed && <Link href="/signin">Sign in</Link>}
        </nav>
      )}
    </header>
  );
}

const posts = [
  [
    "The studio tour",
    "YouTube",
    "Mon",
    "09:00",
    "bg-gradient-to-br from-indigo-300 via-violet-500 to-indigo-950",
  ],
  [
    "Behind the edit",
    "Instagram",
    "Tue",
    "13:00",
    "bg-gradient-to-br from-rose-200 via-pink-400 to-red-700",
  ],
  [
    "Our launch playbook",
    "LinkedIn",
    "Wed",
    "10:30",
    "bg-gradient-to-br from-amber-100 via-orange-300 to-rose-600",
  ],
  [
    "Meet the team",
    "TikTok",
    "Thu",
    "14:00",
    "bg-gradient-to-br from-sky-100 via-blue-400 to-blue-900",
  ],
  [
    "5 ways to reuse a clip",
    "Instagram",
    "Fri",
    "11:00",
    "bg-gradient-to-br from-teal-100 via-emerald-400 to-teal-900",
  ],
  [
    "Friday roundup",
    "YouTube",
    "Fri",
    "16:30",
    "bg-gradient-to-br from-pink-200 via-fuchsia-400 to-purple-900",
  ],
];
const columns = [
  ["Drafting", CircleDashed, "text-zinc-500"],
  ["In Review", CircleDot, "text-amber-600"],
  ["Scheduled", CircleCheck, "text-emerald-600"],
] as const;

function Board() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {columns.map(([label, Icon, tone], i) => (
        <div key={label} className="rounded-2xl bg-zinc-100/80 p-3">
          <h3 className="flex items-center gap-2 px-2 py-3 text-[14px] font-semibold">
            <Icon size={16} className={tone} />
            {label}
            <span className="ml-auto rounded-md bg-zinc-200/70 px-2 text-xs text-zinc-600">
              2
            </span>
          </h3>
          {posts
            .slice(i * 2, i * 2 + 2)
            .map(([name, platform, day, time, color], j) => (
              <article
                key={name}
                className="mt-2 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm"
              >
                {!j && (
                  <div
                    className={
                      color +
                      " relative mb-4 flex h-28 items-center justify-center overflow-hidden rounded-lg"
                    }
                    aria-hidden
                  >
                    <div className="absolute -bottom-24 -left-5 size-48 rounded-full border-[22px] border-white/25 ring-[20px] ring-white/10" />
                    <div className="absolute -right-10 -top-12 size-40 rotate-45 rounded-[36%] bg-white/20 shadow-xl" />
                    {[Play, Layers, AudioLines].map(
                      (Mark, k) =>
                        k === i && (
                          <Mark
                            key={k}
                            size={36}
                            className="relative text-white drop-shadow-md"
                          />
                        ),
                    )}
                  </div>
                )}
                <h4 className="text-[15px] font-bold tracking-tight">{name}</h4>
                <div className="mt-3 flex items-center justify-between gap-1 text-[12px] text-zinc-500">
                  <span className="rounded-md bg-zinc-100 px-2 py-1 font-medium text-zinc-700">
                    {platform}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock3 size={12} />
                    {day} {time}
                  </span>
                </div>
              </article>
            ))}
        </div>
      ))}
    </div>
  );
}
function Week() {
  return (
    <div className="grid gap-2 md:grid-cols-7">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
        <div key={day} className="rounded-xl bg-zinc-50 p-2 md:min-h-80">
          <h3 className="p-2 font-bold">{day}</h3>
          {posts
            .filter((p) => p[2] === day)
            .map(([name, channel, , time, color]) => (
              <div
                key={name}
                className="mb-2 rounded-lg border border-zinc-200 bg-white p-2.5 shadow-sm"
              >
                <div className={color + " mb-2 h-1.5 rounded-full"} />
                <span className="text-xs">
                  {time} · {channel}
                </span>
                <p className="mt-1 font-semibold">{name}</p>
              </div>
            ))}
          {day.startsWith("S") && (
            <p className="p-2 text-zinc-500">Open slot</p>
          )}
        </div>
      ))}
    </div>
  );
}
const conversations = [
  [
    "Maya Chen",
    "Instagram DM",
    "Can I get the studio checklist?",
    "Of course, Maya! I’ll send the checklist here so you can use it for your next shoot.",
  ],
  [
    "Jon Bell",
    "YouTube comment",
    "What mic did you use for the tour?",
    "Hi Jon! We used a wireless lapel mic so we could move between rooms.",
  ],
  [
    "Lea Ortiz",
    "LinkedIn DM",
    "Can we book a walkthrough?",
    "Absolutely, Lea. Would Tuesday or Thursday work better for your team?",
  ],
];
function Messages() {
  const [index, select] = useState(0);
  const [name, channel, message, draft] = conversations[index];
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
      <div>
        {conversations.map(([who, via], i) => (
          <button
            key={who}
            aria-pressed={index === i}
            onClick={() => select(i)}
            className={
              "flex w-full items-center gap-3 rounded-xl p-4 text-left " +
              (index === i ? "bg-indigo-50" : "hover:bg-zinc-50")
            }
          >
            <MessageCircle size={18} />
            <span>
              <b>{who}</b>
              <span className="block text-zinc-600">{via}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-zinc-200 p-6 text-[15px]">
        <b>{name}</b> · {channel}
        <p className="my-6">{message}</p>
        <div className="rounded-xl bg-indigo-50 p-5">
          <h4 className="mb-3 flex items-center gap-2 font-semibold text-indigo-700">
            <Sparkles size={16} />
            AI Draft
          </h4>
          {draft}
        </div>
      </div>
    </div>
  );
}
const views = [
  ["Board", PanelsTopLeft, Board],
  ["Calendar", CalendarDays, Week],
  ["Unified Inbox", Inbox, Messages],
] as const;
function Preview() {
  const [tab, setTab] = useState(0);
  const View = views[tab][2];
  return (
    <section
      aria-label="Interactive product preview"
      className="mx-auto mt-14 max-w-[1020px] rounded-[26px] border border-zinc-200 bg-white/60 p-2 text-left shadow-[0_25px_75px_-28px_#49449045] sm:p-3"
    >
      <div className={surface + " overflow-hidden"}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 p-4 sm:px-7">
          <div className="flex items-center gap-3 text-[14px] font-bold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Layers size={16} />
            </span>
            Studio workspace
            <span className="rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-500">
              Interactive preview
            </span>
          </div>
          <div
            role="group"
            aria-label="Preview view"
            className="flex w-full rounded-xl bg-zinc-100 p-1 sm:w-auto"
          >
            {views.map(([label, Icon], i) => (
              <button
                key={label}
                onClick={() => setTab(i)}
                aria-pressed={i === tab}
                className={
                  "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 py-2.5 text-[12px] font-semibold sm:px-4 sm:text-[13px] " +
                  (i === tab
                    ? "bg-white shadow-sm"
                    : "text-zinc-600 hover:text-black")
                }
              >
                <Icon size={15} className="hidden min-[410px]:block" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="p-3 sm:p-6 md:min-h-[380px]">
          <View />
        </div>
      </div>
    </section>
  );
}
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

const audiences = [
  [
    Video,
    "Creators",
    "Turn one recording into a week of clips and captions. Review every draft before it goes out.",
  ],
  [
    Building2,
    "Agencies",
    "Give each client a separate workspace and a clear place to review campaigns.",
  ],
  [
    BriefcaseBusiness,
    "B2B Sales Teams",
    "Check lead addresses, track conversations, and plan your next follow-up.",
  ],
] as const;
const modules = [
  [
    Layers,
    "Social & Repurpose Hub",
    "Start with a transcript. Shape it into short scripts and posts, then plan your publishing week.",
  ],
  [
    Inbox,
    "Unified Smart Inbox",
    "See comments and DMs together. Assign a conversation or edit an AI draft before replying.",
  ],
  [
    ChartNoAxesCombined,
    "Sales & SEO/GEO Suite",
    "Verify leads, track competitors, and check how easily people and AI search tools can find your site.",
  ],
  [
    Monitor,
    "Windows Voice + Screen Assistant",
    "Give a voice command, review the proposed action, and approve it on your desktop.",
  ],
] as const;
const plans = [
  [
    "Self-Hosted Open Source",
    "0",
    "Forever",
    "Run Tovaro on your own infrastructure.",
    ["MIT license", "Your choice of AI provider", "30 rolling approvals"],
    "/open-source",
    "Explore open source",
  ],
  [
    "Cloud Pro",
    "29",
    "/mo",
    "For teams that want a hosted workspace.",
    ["Managed cloud hosting", "Team collaboration", "500 rolling approvals"],
    "/register",
    "Start free",
  ],
  [
    "Agency White-Label",
    "79",
    "/mo",
    "For agencies managing multiple brands.",
    ["Client workspaces", "White-label branding", "3,000 rolling approvals"],
    "/register",
    "Start free",
  ],
] as const;
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[15px] text-zinc-950 [color-scheme:light]">
      <Header />
      <main>
        <div className="relative isolate">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#18181b08_1px,transparent_1px),linear-gradient(to_bottom,#18181b08_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(black_10%,transparent_95%)]"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_32%_at_50%_55%,#e0e7ff99,transparent)]"
          />
          <div className={wrap + " pt-16 text-center sm:pt-20"}>
            <Link
              href="/open-source"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-[13px] font-semibold shadow-sm hover:border-indigo-300"
            >
              <Code2 size={16} className="text-indigo-600" />
              MIT Open-Source
              <ArrowUpRight size={14} />
            </Link>
            <h1 className="mx-auto mt-7 max-w-[1020px] text-balance text-[clamp(39px,6vw,76px)] font-bold leading-[1.09] tracking-[-.065em]">
              One calm workspace for <br className="hidden lg:block" />
              your socials, inbox,{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                and growth.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-[620px] text-pretty text-[17px] leading-relaxed tracking-tight text-zinc-600 sm:text-[19px]">
              Plan content, reply to customers, and follow up with leads. Let AI
              prepare the drafts while you decide what goes out.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/register" className={button + " " + dark}>
                Start Free — No Card Needed
                <ArrowRight size={17} />
              </Link>
              <Link
                href="/studio"
                className={
                  button + " border border-zinc-200 bg-white shadow-sm"
                }
              >
                Open Live Dashboard
                <ArrowUpRight size={17} />
              </Link>
            </div>
            <Preview />
          </div>
        </div>
        <div className={wrap}>
          <section id="solutions" className="scroll-mt-24 py-24">
            <h2 className={title}>Who it’s for</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {audiences.map(([Icon, label, desc]) => (
                <article key={label} className={surface + " p-7"}>
                  <Icon size={24} strokeWidth={1.7} />
                  <h3 className="mb-2 mt-6 text-[21px] font-bold tracking-tight">
                    {label}
                  </h3>
                  <p className="leading-relaxed text-zinc-600">{desc}</p>
                </article>
              ))}
            </div>
          </section>
          <section id="modules" className="scroll-mt-28">
            <h2 className={title}>Four modules, one workspace</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-5">
              {modules.map(([Icon, label, desc], i) => (
                <article
                  key={label}
                  className={
                    surface +
                    " p-8 sm:p-10 " +
                    (i === 0 || i === 3 ? "md:col-span-3" : "md:col-span-2")
                  }
                >
                  <div className="inline-flex rounded-2xl bg-indigo-50 p-4 text-indigo-600">
                    <Icon size={24} />
                  </div>
                  <h3 className="mb-3 mt-6 text-[24px] font-bold leading-tight tracking-tight">
                    {label}
                  </h3>
                  <p className="max-w-[510px] leading-relaxed text-zinc-600">
                    {desc}
                  </p>
                  {i === 0 && (
                    <div className="mt-6 flex flex-wrap gap-2">
                      {[
                        "YouTube",
                        "Instagram",
                        "TikTok",
                        "LinkedIn",
                        "Facebook",
                      ].map((x) => (
                        <span
                          key={x}
                          className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[12px] font-semibold"
                        >
                          {x}
                        </span>
                      ))}
                    </div>
                  )}
                  {i === 3 && (
                    <p className="mt-6 text-[13px]">
                      <kbd className="mr-2 rounded-lg border border-b-2 border-zinc-200 bg-zinc-50 px-3 py-2">
                        Ctrl+Alt+Esc
                      </kbd>{" "}
                      Stop all actions
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section id="pricing" className="scroll-mt-20 py-24">
            <h2 className={title + " text-center"}>Pricing</h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {plans.map(([label, price, period, desc, items, url, cta], i) => (
                <article
                  key={label}
                  className={
                    surface +
                    " relative flex flex-col p-7 " +
                    (i === 1 ? "ring-2 ring-zinc-950" : "")
                  }
                >
                  {i === 1 && (
                    <span className="absolute -top-4 left-6 rounded-full bg-zinc-950 px-4 py-1 text-[12px] font-semibold text-white">
                      Most Popular
                    </span>
                  )}
                  <h3 className="text-[20px] font-bold tracking-tight">
                    {label}
                  </h3>
                  <p className="my-5 flex items-baseline gap-2">
                    <b className="text-[46px] tracking-[-.06em]">${price}</b>
                    <span className="text-zinc-500">{period}</span>
                  </p>
                  <p className="flex-1 text-zinc-600">{desc}</p>
                  <ul className="my-7 space-y-3 border-t border-zinc-200 pt-6 text-[14px]">
                    {items.map((item) => (
                      <li key={item} className="flex items-center gap-3">
                        <Check size={16} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link
                    className={
                      button + " " + (i === 1 ? dark : "border border-zinc-200")
                    }
                    href={url}
                  >
                    {cta}
                    <ArrowRight size={16} />
                  </Link>
                </article>
              ))}
            </div>
          </section>
          <section className="mx-auto max-w-[780px] pb-24">
            <h2 className="mb-6 text-[30px] font-bold tracking-tight">
              Frequently asked questions
            </h2>
            {FAQS.map(({ q, a }) => (
              <details key={q} className="group border-b border-zinc-200">
                <summary className="flex items-center justify-between gap-3 py-5 font-semibold">
                  {q}
                  <ChevronDown
                    className="shrink-0 group-open:rotate-180"
                    size={18}
                  />
                </summary>
                <p className="pb-6 leading-relaxed text-zinc-600">{a}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <footer className="border-t border-zinc-200 bg-white">
        <div
          className={
            wrap + " flex flex-wrap items-center justify-between gap-6 py-10"
          }
        >
          <Brand />
          <nav className="flex flex-wrap gap-5 text-[14px] text-zinc-600">
            {[
              ["Docs", "/docs"],
              ["Privacy policy", "/privacy-policy"],
              ["Terms of service", "/terms-of-service"],
              ["Data deletion", "/data-deletion"],
            ].map(([name, path]) => (
              <Link key={path} className="hover:text-black" href={path}>
                {name}
              </Link>
            ))}
            <a
              href="mailto:sam@zotirlabs.com"
              className="flex items-center gap-2"
            >
              <Send size={14} />
              sam@zotirlabs.com
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
