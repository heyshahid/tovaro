"use client";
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
      <main className="mx-auto mt-24 max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 text-zinc-950 shadow-sm">
        <h1 className="text-2xl font-bold">Content Studio</h1>
        <p className="my-5" role="alert">
          {error}
        </p>
        <div className="flex flex-wrap gap-4 font-semibold">
          <Link href="/signin">Sign in</Link>
          <Link href="/onboarding">Workspace setup</Link>
          <Link href="/dashboard">Dashboard</Link>
          <button onClick={() => location.reload()}>Retry</button>
        </div>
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
      className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-zinc-800"
    >
      <Plus size={15} />
      New
    </button>
  );
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[14px] text-zinc-900 [color-scheme:light] lg:flex">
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
          " fixed inset-y-0 left-0 z-30 w-[239px] shrink-0 flex-col border-r border-zinc-200 bg-white p-5 lg:sticky lg:top-0 lg:flex lg:h-screen"
        }
      >
        <Link
          href="/"
          className="flex items-center gap-3 p-2 text-[20px] font-bold tracking-tight"
        >
          <span className="rounded-xl bg-indigo-600 p-2 text-white">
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
                  ? "bg-indigo-50 text-indigo-700"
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
          className="flex items-center justify-between border-t border-zinc-200 p-3 font-semibold"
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
        <header className="flex h-[64px] items-center gap-3 border-b border-zinc-200 bg-white px-5 text-[13px] sm:px-9">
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
            {view === "Page" ? current?.title || "Untitled" : "Content planner"}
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
                className="font-semibold text-red-700"
                onClick={() => void flush()}
              >
                Retry save
              </button>
            )}
            {view === "Page" && current && (
              <button
                className="ml-auto text-red-700"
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
            className="mb-7 mt-6 flex gap-4 border-b border-zinc-200 sm:gap-7"
          >
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={name === view}
                className={
                  "flex items-center gap-2 border-b-2 py-3 text-[13px] font-semibold " +
                  (view === name
                    ? "border-zinc-950"
                    : "border-transparent text-zinc-500 hover:text-zinc-900")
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
                <Icon size={16} />
                {name}
              </button>
            ))}
          </div>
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
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-zinc-200 bg-white py-16">
              <p>Create your first page in this workspace.</p>
              {add}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
