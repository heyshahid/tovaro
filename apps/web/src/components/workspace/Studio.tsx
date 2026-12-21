"use client";
import { MotionConfig } from "framer-motion";
import { Indicator, SwitchView } from "./Motion";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  PanelsTopLeft,
  CalendarDays,
  FileText,
  Plus,
  ArrowUpRight,
  Layers,
  PanelLeft,
  ChevronRight,
} from "lucide-react";
import Workspace from "@/components/Workspace";
import { type ItemStatus } from "@/types/workspace";
import KanbanBoard from "./KanbanBoard";
import ContentCalendar from "./ContentCalendar";
import NotionEditor from "./NotionEditor";

import { useContentItems } from "./useContentItems";
const tabs = [
  ["Kanban", PanelsTopLeft],
  ["Calendar", CalendarDays],
  ["Page", FileText],
] as const;
type Tab = (typeof tabs)[number][0];

export default function Studio({ endpoint }: { endpoint: string }) {
  const {
    items,
    workspace,
    update,
    createPage,
    deletePage,
    error,
    busy,
    saving,
    failed,
    flush,
  } = useContentItems(endpoint);
  const [selected, select] = useState("");
  const [view, setView] = useState<Tab>("Kanban");
  const [month, setMonth] = useState<Date>();
  const [sidebar, toggle] = useState(false);
  const [publishing, setPublishing] = useState(false);
  useEffect(() => {
    const sync = () => setPublishing(location.hash === "#Content");
    queueMicrotask(() => {
      const today = new Date();

      setMonth(today);
      sync();
    });
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function open(id: string) {
    select(id);
    setView("Page");
    toggle(false);
  }
  async function create(status: ItemStatus = "idea") {
    const id = await createPage(status);
    if (id) open(id);
  }
  const current = items.find((item) => item.id === selected) ?? items[0];
  if (publishing)
    return (
      <>
        <a href="#workspace" className="block p-4 font-semibold">
          ← Back to Studio
        </a>
        <Workspace mode="studio" />
      </>
    );
  if (!workspace && error)
    return (
      <main className="grid min-h-screen place-items-center bg-[#F7F7F5] px-5 text-[#111110]">
        <section className="w-full max-w-[420px] rounded-2xl border border-black/[0.06] bg-white p-9 shadow-sm">
          <Link
            href="/"
            className="mb-10 flex items-center gap-2 font-semibold"
          >
            <Layers size={18} />
            Tovaro
          </Link>
          <h1 className="text-2xl font-bold">Content Studio</h1>
          <p className="my-5" role="alert">
            {error}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-[13px] font-semibold">
            {error.startsWith("Sign in") ? (
              <>
                <Link
                  className="rounded-lg bg-[#111110] px-5 py-3 text-white motion-safe:active:scale-[0.98]"
                  href="/signin"
                >
                  Sign in
                </Link>
                <Link href="/signup">Create account</Link>
              </>
            ) : (
              <>
                <Link href="/onboarding">Workspace setup</Link>
                <Link href="/dashboard">Dashboard</Link>
                <button onClick={() => location.reload()}>Retry</button>
              </>
            )}
          </div>
        </section>
      </main>
    );
  if (!workspace || !month)
    return (
      <div className="min-h-screen bg-zinc-50 p-8 text-zinc-600">
        Opening Studio…
      </div>
    );
  const props = { items, onOpen: open };
  const add = (
    <button
      disabled={busy}
      onClick={() => create()}
      className="flex items-center justify-center gap-1.5 rounded-lg bg-[#111110] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-zinc-800"
    >
      <Plus size={15} />
      New
    </button>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className="tabular-nums [--accent:#111110] motion-safe:[&_button]:transition-transform motion-safe:[&_button:active]:scale-[0.98] min-h-screen bg-[#FAFAFA] text-[14px] text-[#111110] [color-scheme:light] lg:flex">
        {sidebar && (
          <button
            aria-label="Close sidebar"
            onClick={() => toggle(false)}
            className="fixed inset-0 z-20 bg-black/20 lg:hidden"
          />
        )}
        <aside
          className={
            (sidebar ? "flex" : "hidden") +
            " fixed inset-y-0 left-0 z-30 w-[239px] shrink-0 flex-col border-r border-black/[0.06] bg-white p-5 lg:sticky lg:top-0 lg:flex lg:h-screen"
          }
        >
          <Link
            href="/"
            className="flex items-center gap-3 p-2 text-[20px] font-bold tracking-tight"
          >
            <span className="rounded-xl bg-[#111110] p-2 text-white">
              <Layers size={19} />
            </span>
            Tovaro
          </Link>
          <div className="mb-3 mt-10 flex items-center justify-between pl-2">
            <h2 className="text-[12px] font-semibold text-zinc-500">
              Workspace pages
            </h2>
            {add}
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto">
            {items.map((item) => (
              <button
                key={item.id}
                title={item.title || "Untitled"}
                onClick={() => open(item.id)}
                className={
                  "mb-1 flex w-full items-center gap-2 rounded-lg p-3 text-left text-[13px] font-medium hover:bg-zinc-100 " +
                  (view === "Page" && item.id === selected
                    ? "bg-[#F7F7F5] text-zinc-700"
                    : "text-zinc-700")
                }
              >
                <FileText className="shrink-0" size={16} />
                <span className="line-clamp-2 [overflow-wrap:anywhere]">
                  {item.title || "Untitled"}
                </span>
              </button>
            ))}
          </nav>
          <a
            href="#Content"
            className="flex items-center justify-between border-t border-black/[0.06] p-3 font-semibold"
          >
            Publishing tools
            <ArrowUpRight size={16} />
          </a>
          <Link
            href="/dashboard"
            className="flex items-center justify-between p-3 font-semibold"
          >
            Dashboard
            <ArrowUpRight size={16} />
          </Link>
        </aside>
        <main className="min-w-0 flex-1">
          <header className="flex h-[64px] items-center gap-3 border-b border-black/[0.06] bg-white px-5 text-[13px] sm:px-9">
            <button
              aria-label="Open sidebar"
              className="lg:hidden"
              onClick={() => toggle(true)}
            >
              <PanelLeft size={19} />
            </button>
            <span className="text-zinc-500">Studio</span>
            <ChevronRight size={14} />
            <span className="min-w-0 truncate font-semibold">
              {view === "Page"
                ? current?.title || "Untitled"
                : "Content planner"}
            </span>
            <div className="ml-auto lg:hidden">{add}</div>
          </header>
          <div className="mx-auto max-w-[1700px] px-4 py-8 sm:px-9">
            <h1 className="text-[32px] font-bold tracking-[-0.045em]">
              Content Studio
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-zinc-500">
              <b>{workspace.name}</b>
              <span role="status">
                {error || failed || (busy || saving ? "Saving…" : "Saved")}
              </span>
              {failed && (
                <button
                  className="font-semibold text-zinc-700 underline"
                  onClick={() => void flush()}
                >
                  Retry save
                </button>
              )}
              {view === "Page" && current && (
                <button
                  className="ml-auto text-zinc-700 underline"
                  disabled={saving || busy}
                  onClick={async () => {
                    if (await deletePage(current.id)) {
                      setView("Kanban");
                      select("");
                    }
                  }}
                >
                  Delete page
                </button>
              )}
            </div>
            <div
              role="group"
              aria-label="Studio view"
              className="mb-7 mt-6 inline-flex max-w-full rounded-xl border border-black/[0.06] bg-[#F0F0ED] p-1"
            >
              {tabs.map(([name, Icon]) => (
                <button
                  key={name}
                  aria-pressed={name === view}
                  className={
                    "relative isolate flex items-center gap-2 rounded-lg px-3 py-2.5 text-[12px] sm:px-5 sm:text-[13px] font-semibold " +
                    (view === name
                      ? "text-[#111110]"
                      : "text-zinc-600 hover:text-[#111110]")
                  }
                  onClick={() => {
                    if (
                      name === "Calendar" &&
                      view === "Page" &&
                      current?.scheduledDate
                    )
                      setMonth(new Date(current?.scheduledDate + "T12:00"));
                    setView(name);
                  }}
                >
                  {name === view && <Indicator id="studio-view" />}
                  <Icon size={16} className="hidden min-[380px]:block" />
                  {name}
                </button>
              ))}
            </div>
            <SwitchView name={view}>
              {view === "Kanban" ? (
                <KanbanBoard
                  {...props}
                  onNew={create}
                  onMove={(id, status) => update(id, { status })}
                />
              ) : view === "Calendar" ? (
                <ContentCalendar {...props} month={month} onMonth={setMonth} />
              ) : current ? (
                <fieldset disabled={busy}>
                  <NotionEditor
                    item={current}
                    onChange={(item) => update(item.id, item)}
                  />
                </fieldset>
              ) : (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-black/[0.06] bg-white py-16">
                  <p>Create your first page in this workspace.</p>
                  {add}
                </div>
              )}
            </SwitchView>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
