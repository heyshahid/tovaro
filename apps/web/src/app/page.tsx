"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import {
  entrance,
  Indicator,
  SwitchView,
  RevealCard,
  spring,
} from "@/components/workspace/Motion";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  PanelsTopLeft,
  Inbox,
  PenLine,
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
  CircleDashed,
  CircleDot,
  CircleCheck,
} from "lucide-react";
import { api } from "@/lib/api";

const wrap = "mx-auto w-full max-w-[1160px] px-5 sm:px-10";
const surface =
  "rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_4px_#18181b05,0_8px_24px_#18181b03]";
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-[15px] font-semibold tracking-tight motion-safe:transition-transform motion-safe:active:scale-[0.98]";
const dark = "bg-[#111110] text-white shadow-md hover:bg-zinc-800";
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
      <svg aria-hidden viewBox="0 0 32 32" className="size-9">
        <rect width="32" height="32" rx="9" fill="#111110" />
        <path d="M6 9h20l-3 5H9zm7 7h6v7l-6 3z" fill="white" />
      </svg>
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
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-md">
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
        <nav className="grid gap-2 border-t border-black/[0.06] bg-white p-6 text-lg lg:hidden">
          {links}
          {!signed && <Link href="/signin">Sign in</Link>}
        </nav>
      )}
    </header>
  );
}

const posts = [
  ["The studio tour", "YouTube", "Mon", "09:00"],
  ["Behind the edit", "Instagram", "Tue", "13:00"],
  ["Our launch playbook", "LinkedIn", "Wed", "10:30"],
  ["Meet the team", "TikTok", "Thu", "14:00"],
  ["5 ways to reuse a clip", "Instagram", "Fri", "11:00"],
  ["Friday roundup", "YouTube", "Fri", "16:30"],
];
const columns = [
  ["Drafting", CircleDashed, "text-zinc-500"],
  ["In Review", CircleDot, "text-zinc-600"],
  ["Scheduled", CircleCheck, "text-zinc-700"],
] as const;

function Cover({ index }: { index: number }) {
  const dark = index !== 1;
  return (
    <div
      aria-hidden
      className={
        "relative mb-4 overflow-hidden rounded-lg " +
        (dark ? "bg-[#242422] text-[#f5f4ef]" : "bg-[#eae9e4] text-[#292926]")
      }
    >
      <svg
        viewBox="0 0 300 104"
        fill="none"
        className="w-full"
        stroke="currentColor"
        strokeWidth="1"
      >
        {index === 0
          ? Array.from({ length: 15 }, (_, i) => (
              <path
                key={i}
                d="M0 94 105 10 190 94 300 20"
                transform={"translate(0 " + (i * 4 - 24) + ")"}
              />
            ))
          : index === 1
            ? Array.from({ length: 13 }, (_, i) => (
                <rect
                  key={i}
                  x={106 + i * 7}
                  y={-8 + i * 3}
                  width="86"
                  height="106"
                  transform="rotate(23 180 52)"
                />
              ))
            : Array.from({ length: 41 }, (_, i) => {
                const height =
                  6 + Math.abs(Math.sin(i * 0.32) * Math.cos(i * 0.14)) * 76;
                return (
                  <line
                    key={i}
                    x1={86 + i * 5}
                    x2={86 + i * 5}
                    y1={52 - height / 2}
                    y2={52 + height / 2}
                    strokeWidth={2}
                  />
                );
              })}
      </svg>
      <span className="absolute bottom-3 left-3 rounded bg-[#111110] px-2 py-1 font-mono text-[10px] tracking-widest text-white">
        {["REC / 02:14", "VOL. 01", "CUT / 00:45"][index]}
      </span>
    </div>
  );
}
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
            .map(([name, platform, day, time], j) => (
              <motion.article
                whileHover={{ y: -2 }}
                transition={spring}
                key={name}
                className="mt-2 rounded-xl border border-black/[0.06] bg-white p-3.5 shadow-sm"
              >
                {!j && <Cover index={i} />}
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
              </motion.article>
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
            .map(([name, channel, , time]) => (
              <div
                key={name}
                className="mb-2 rounded-lg border border-black/[0.06] bg-white p-2.5 shadow-sm"
              >
                <div className="mb-2 h-px w-6 bg-zinc-500" />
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
              (index === i ? "bg-[#F7F7F5]" : "hover:bg-zinc-50")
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
      <div className="rounded-xl border border-black/[0.06] p-6 text-[15px]">
        <b>{name}</b> · {channel}
        <p className="my-6">{message}</p>
        <div className="rounded-xl bg-[#F7F7F5] p-5">
          <h4 className="mb-3 flex items-center gap-2 font-semibold text-zinc-700">
            <PenLine size={16} />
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
      className="mx-auto mt-14 max-w-[1020px] rounded-[26px] border border-black/[0.06] bg-[#F7F7F5] p-2 text-left shadow-[0_20px_52px_-24px_#11111030] sm:p-3"
    >
      <div className={surface + " overflow-hidden"}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] p-4 sm:px-7">
          <div className="flex items-center gap-3 text-[14px] font-bold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#111110] text-white">
              <Layers size={16} />
            </span>
            Studio workspace
            <span className="rounded-full border border-black/[0.06] px-2.5 py-1 text-[11px] font-medium text-zinc-500">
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
                  "relative isolate flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 py-2.5 text-[12px] font-semibold sm:px-4 sm:text-[13px] " +
                  (i === tab
                    ? "text-[#111110]"
                    : "text-zinc-600 hover:text-black")
                }
              >
                {tab === i && <Indicator id="preview-view" />}
                <Icon size={15} className="hidden min-[410px]:block" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="p-3 sm:p-6 md:min-h-[380px]">
          <SwitchView name={views[tab][0]}>
            <View />
          </SwitchView>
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
    <MotionConfig reducedMotion="user">
      <div className="tabular-nums [--accent:#111110] motion-safe:[&_button]:transition-transform motion-safe:[&_button:active]:scale-[0.98] min-h-screen bg-[#FAFAFA] text-[15px] text-[#111110] [color-scheme:light]">
        <Header />
        <main>
          <div className="relative isolate">
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#18181b08_1px,transparent_1px),linear-gradient(to_bottom,#18181b08_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(black_10%,transparent_95%)]"
            />
            <div className={wrap + " pt-16 text-center sm:pt-20"}>
              <Link
                href="/open-source"
                className="inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-4 py-2 text-[13px] font-semibold shadow-sm hover:border-zinc-300"
              >
                <Code2 size={16} className="text-zinc-600" />
                MIT Open-Source
                <ArrowUpRight size={14} />
              </Link>
              <motion.h1
                {...entrance(0)}
                className="mx-auto mt-7 max-w-[1020px] text-balance text-[clamp(39px,6vw,76px)] font-bold leading-[1.09] tracking-[-.065em]"
              >
                One calm workspace for <br className="hidden lg:block" />
                your socials, inbox,{" "}
                <span className="text-zinc-500">and growth.</span>
              </motion.h1>
              <motion.p
                {...entrance(1)}
                className="mx-auto mt-6 max-w-[620px] text-pretty text-[17px] leading-relaxed tracking-tight text-zinc-600 sm:text-[19px]"
              >
                Plan content, reply to customers, and follow up with leads. Let
                AI prepare the drafts while you decide what goes out.
              </motion.p>
              <motion.div
                {...entrance(2)}
                className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"
              >
                <Link href="/register" className={button + " " + dark}>
                  Start Free — No Card Needed
                  <ArrowRight size={17} />
                </Link>
                <Link
                  href="/studio"
                  className={
                    button + " border border-black/[0.06] bg-white shadow-sm"
                  }
                >
                  Open Live Dashboard
                  <ArrowUpRight size={17} />
                </Link>
              </motion.div>
              <motion.div {...entrance(3)}>
                <Preview />
              </motion.div>
            </div>
          </div>
          <div className={wrap}>
            <section id="solutions" className="scroll-mt-24 py-24">
              <h2 className={title}>Who it’s for</h2>
              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {audiences.map(([Icon, label, desc]) => (
                  <RevealCard key={label} className={surface + " p-7"}>
                    <Icon size={24} strokeWidth={1.7} />
                    <h3 className="mb-2 mt-6 text-[21px] font-bold tracking-tight">
                      {label}
                    </h3>
                    <p className="leading-relaxed text-zinc-600">{desc}</p>
                  </RevealCard>
                ))}
              </div>
            </section>
            <section id="modules" className="scroll-mt-28">
              <h2 className={title}>Four modules, one workspace</h2>
              <div className="mt-8 grid gap-5 md:grid-cols-5">
                {modules.map(([Icon, label, desc], i) => (
                  <RevealCard
                    key={label}
                    className={
                      surface +
                      " p-8 sm:p-10 " +
                      (i === 0 || i === 3 ? "md:col-span-3" : "md:col-span-2")
                    }
                  >
                    <div className="inline-flex rounded-2xl bg-[#F7F7F5] p-4 text-zinc-600">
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
                            className="rounded-lg border border-black/[0.06] bg-zinc-50 px-3 py-1.5 text-[12px] font-semibold"
                          >
                            {x}
                          </span>
                        ))}
                      </div>
                    )}
                    {i === 3 && (
                      <p className="mt-6 text-[13px]">
                        <kbd className="mr-2 rounded-lg border border-b-2 border-black/[0.06] bg-zinc-50 px-3 py-2">
                          Ctrl+Alt+Esc
                        </kbd>{" "}
                        Stop all actions
                      </p>
                    )}
                  </RevealCard>
                ))}
              </div>
            </section>
            <section id="pricing" className="scroll-mt-20 py-24">
              <h2 className={title + " text-center"}>Pricing</h2>
              <div className="mt-12 grid gap-6 lg:grid-cols-3">
                {plans.map(
                  ([label, price, period, desc, items, url, cta], i) => (
                    <RevealCard
                      key={label}
                      className={
                        surface +
                        " relative flex flex-col p-7 " +
                        (i === 1 ? "ring-1 ring-[#111110]" : "")
                      }
                    >
                      {i === 1 && (
                        <span className="absolute -top-4 left-6 rounded-full bg-[#111110] px-4 py-1 text-[12px] font-semibold text-white">
                          Most Popular
                        </span>
                      )}
                      <h3 className="text-[20px] font-bold tracking-tight">
                        {label}
                      </h3>
                      <p className="my-5 flex items-baseline gap-2">
                        <b className="text-[46px] tracking-[-.06em]">
                          ${price}
                        </b>
                        <span className="text-zinc-500">{period}</span>
                      </p>
                      <p className="flex-1 text-zinc-600">{desc}</p>
                      <ul className="my-7 space-y-3 border-t border-black/[0.06] pt-6 text-[14px]">
                        {items.map((item) => (
                          <li key={item} className="flex items-center gap-3">
                            <Check size={16} />
                            {item}
                          </li>
                        ))}
                      </ul>
                      <Link
                        className={
                          button +
                          " " +
                          (i === 1 ? dark : "border border-black/[0.06]")
                        }
                        href={url}
                      >
                        {cta}
                        <ArrowRight size={16} />
                      </Link>
                    </RevealCard>
                  ),
                )}
              </div>
            </section>
            <section className="mx-auto max-w-[780px] pb-24">
              <h2 className="mb-6 text-[30px] font-bold tracking-tight">
                Frequently asked questions
              </h2>
              {FAQS.map(({ q, a }) => (
                <details key={q} className="group border-b border-black/[0.06]">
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
        <footer className="border-t border-black/[0.06] bg-white">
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
    </MotionConfig>
  );
}
