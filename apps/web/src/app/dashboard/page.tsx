"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  MessagesSquare,
  Send,
  Users,
  Globe,
  Workflow,
  Bot,
  Zap,
  Monitor,
  History,
  Plug,
  Settings,
  Plus,
  Menu,
  X,
  Search,
  LogOut,
  ChevronDown,
  Command,
  PanelLeft,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel } from "@/components/Workspace";
import { Theme } from "@/components/Site";
import { Tools } from "./Tools";
import { Charts, Overview, Supervisor, Feed } from "./Overview";
import { Rules, Editor, Canvas } from "./Rules";
import { Inbox } from "./Inbox";
import { Context, Data, User, Space, Rule, pending, admin } from "./types";
import "./command.css";

const groups = [
  [
    "Workspace",
    [
      ["overview", "Overview", LayoutDashboard],
      ["reports", "Analytics & Reports", ChartNoAxesCombined],
    ],
  ],
  [
    "Modules",
    [
      ["social", "Social & Repurpose Hub", Send],
      ["inbox", "Smart Inbox", MessagesSquare],
      ["sales", "Leads & Outreach", Users],
      ["seo", "SEO / GEO & Competitors", Globe],
    ],
  ],
  [
    "AI Ops",
    [
      ["supervisor", "AI Supervisor", Bot],
      ["canvas", "Visual Workflows", Workflow],
      ["automations", "Automations", Zap],
      ["devices", "Windows Assistant", Monitor],
    ],
  ],
  [
    "System",
    [
      ["activity", "Activity Log", History],
      ["integrations", "Integrations", Plug],
      ["account", "Settings & Account", Settings],
    ],
  ],
] as const;
const views = groups.flatMap(([, items]) => [...items]);
export default function Dashboard() {
  const router = useRouter();
  const [session, set] = useState<{ me: User; spaces: Space[]; ws: Space }>();
  const [error, fail] = useState("");
  useEffect(() => {
    let mounted = true;
    async function start() {
      try {
        const me = await api("/auth/me");
        const spaces: Space[] = await api("/workspaces");
        if (!mounted) return;
        if (!spaces.length) {
          router.replace("/onboarding");
          return;
        }
        const ws =
          spaces.find((s) => s.id === localStorage.workspace) ?? spaces[0];
        localStorage.workspace = ws.id;
        if (ws.role === "Client") {
          router.replace("/client-portal");
          return;
        }
        set({ me, spaces, ws });
      } catch (e) {
        if (
          String(e).includes("Not authenticated") ||
          String(e).includes("Authentication required")
        )
          router.replace("/signin");
        else fail(String(e));
      }
    }
    void start();
    return () => {
      mounted = false;
    };
  }, [router]);
  if (!session)
    return (
      <main className="paper" role="status">
        {error || "Opening your workspace…"}
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  return (
    <Center
      key={session.ws.id}
      {...session}
      switchTo={(ws) => {
        localStorage.workspace = ws.id;
        if (ws.role === "Client") router.push("/client-portal");
        else set({ ...session, ws });
      }}
    />
  );
}
function Center({
  me,
  spaces,
  ws,
  switchTo,
}: {
  me: User;
  spaces: Space[];
  ws: Space;
  switchTo: (w: Space) => void;
}) {
  const router = useRouter();
  const root = "/w/" + ws.id;
  const [data, load] = useState<Data>();
  const [view, select] = useState("overview");
  const [nav, show] = useState(false);
  const [editing, edit] = useState<Rule | null | undefined>();
  const [error, tell] = useState("");
  const [online, connect] = useState(false);
  const [busy, lock] = useState(false);
  const [query, search] = useState("");
  const [focus, choose] = useState("");
  const [compact, collapse] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++version.current;
    try {
      const next = await api(root + "/command");
      if (n === version.current) {
        load(next);
        connect(true);
      }
    } catch (e) {
      if (n !== version.current) return;
      connect(false);
      if (
        /Sign in first|Not authenticated|Authentication required/.test(
          String(e),
        )
      )
        router.replace("/signin");
      else if (/permissions|member|portal/i.test(String(e)))
        router.replace("/account");
      else tell(String(e));
    }
  }, [root, router]);
  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1);
      select(views.some((v) => v[0] === hash) ? hash : "overview");
    };
    const shortcuts = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show(false);
        search("");
        edit(undefined);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    const first = setTimeout(() => {
      sync();
      void refresh();
    }, 0);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 15000);
    window.addEventListener("hashchange", sync);
    window.addEventListener("keydown", shortcuts);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("keydown", shortcuts);
    };
  }, [refresh]);
  function go(id: string) {
    show(false);
    search("");
    tell("");
    choose("");
    if (id === "account") {
      router.push("/account");
      return;
    }
    history.pushState(null, "", id === "overview" ? "/dashboard" : "#" + id);
    select(id);
  }
  async function run(path: string, payload: unknown, method = "POST") {
    if (busy) return false;
    lock(true);
    tell("");
    try {
      await api(path, payload, method);
      await refresh();
      return true;
    } catch (e) {
      tell(String(e));
      return false;
    } finally {
      lock(false);
    }
  }
  const d = data;
  if (!d)
    return (
      <main className="paper">
        <p role="status">{error || "Loading command center…"}</p>
        {error && <button onClick={refresh}>Retry</button>}
      </main>
    );
  const ctx: Context = { d, root, busy, run, go };
  const unread = d.messages.filter((m) => !m.is_read).length;
  const approvals = pending(d).length;
  const live = !online
    ? "Offline"
    : d.policy.mode === "paused"
      ? "Paused"
      : "Live";
  const hits = query.trim()
    ? [
        ...views.map(([id, label]) => ({ id, label, detail: "" })),
        ...d.messages.map((m) => ({
          id: "inbox",
          label: m.sender + " · " + m.content,
          detail: m.thread_id,
        })),
        ...d.leads.map((l) => ({
          id: "sales",
          label: l.company + " · " + l.contact_email,
          detail: l.id,
        })),
        ...d.tasks
          .filter((t) => t.kind === "publish")
          .map((t) => ({
            id: "social",
            label: t.body.channel + " · " + t.body.text,
            detail: t.id,
          })),
        ...d.rules.map((r) => ({
          id: "automations",
          label: r.name,
          detail: r.id,
        })),
      ]
        .filter((h) =>
          h.label.toLowerCase().includes(query.trim().toLowerCase()),
        )
        .slice(0, 10)
    : [];
  function open(h: (typeof hits)[number]) {
    go(h.id);
    choose(h.detail);
    if (h.id === "automations" && h.detail)
      edit(d?.rules.find((r) => r.id === h.detail));
  }
  function studio(section: string) {
    return (
      <div className="paper workspace">
        <Panel
          section={section}
          role={d!.role}
          mode="studio"
          me={me}
          w={ws.id}
          onChange={refresh}
        />
      </div>
    );
  }
  function tools(id: string) {
    return (
      <div className="cc-tools">
        <Tools activeWs={ws} activeNav={id} key={id} />
      </div>
    );
  }
  return (
    <div
      className={
        "cc " + (compact ? "compact " : "") + (nav ? "drawer-open" : "")
      }
    >
      {nav && (
        <button
          aria-label="Close drawer"
          className="veil"
          onClick={() => show(false)}
        />
      )}
      <aside className="rail" aria-label="Workspace navigation">
        <div className="cc-brand">
          <Image alt="" width={32} height={32} src="/tovaro-icon.png" />
          Tovaro
          <button
            className="mobile"
            aria-label="Close menu"
            onClick={() => show(false)}
          >
            <X />
          </button>
        </div>
        <label className="switcher">
          <span className="workspace-name">{ws.name}</span>
          <span className="role">{d.role}</span>
          <ChevronDown size={15} />
          <select
            aria-label="Switch workspace"
            value={ws.id}
            onChange={(e) => {
              if (e.target.value === "+") router.push("/onboarding");
              else switchTo(spaces.find((s) => s.id === e.target.value)!);
            }}
          >
            {spaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} · {w.role}
              </option>
            ))}
            <option value="+">+ New workspace</option>
          </select>
        </label>
        <nav>
          {groups.map(([title, items]) => (
            <section key={title}>
              <h3>{title}</h3>
              {items.map(([id, label, Icon]) => (
                <button
                  key={id}
                  aria-current={view === id ? "page" : undefined}
                  onClick={() => go(id)}
                >
                  <Icon size={17} />
                  {label}
                  {id === "inbox" && unread > 0 && <b>{unread}</b>}
                  {id === "supervisor" && (
                    <>
                      {approvals > 0 && <b>{approvals}</b>}
                      <small className={live === "Live" ? "green" : ""}>
                        ● {live}
                      </small>
                    </>
                  )}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <div className="rail-end">
          <Link href="/account/billing" className="quota">
            <strong>
              {
                (
                  {
                    free: "Self-hosted",
                    pro: "Cloud Pro",
                    agency: "Agency",
                  } as Record<string, string>
                )[d.tier]
              }
            </strong>
            <ArrowUpRight size={15} />
            <progress value={d.used} max={d.quota} />
            <small>
              {d.used.toLocaleString()} / {d.quota.toLocaleString()} approvals ·
              30 days
            </small>
          </Link>
          <div className="line">
            <details className="profile">
              <summary>
                <span className="avatar">
                  {me.name.slice(0, 2).toUpperCase()}
                </span>
                <span>
                  {me.name}
                  <small>{me.email}</small>
                </span>
              </summary>
              <div>
                <Link href="/account">My account</Link>
                <Link href="/account/team">Manage team</Link>
                <Link href="/studio">Open Studio</Link>
              </div>
            </details>
            <button
              title="Log out"
              onClick={async () => {
                try {
                  await api("/auth/logout", {});
                  location.replace("/signin");
                } catch (e) {
                  tell(String(e));
                }
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="cc-main">
        <header className="topbar">
          <button
            aria-label="Open navigation"
            className="mobile"
            onClick={() => show(true)}
          >
            <Menu />
          </button>
          <button
            className="desktop"
            title="Toggle sidebar"
            onClick={() => collapse(!compact)}
          >
            <PanelLeft size={18} />
          </button>
          <div className="finder">
            <Search size={17} />
            <input
              ref={input}
              aria-label="Search workspace"
              placeholder="Search posts, leads, inbox, workflows..."
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits[0]) open(hits[0]);
              }}
            />
            <kbd>
              <Command size={11} /> K
            </kbd>
            {query && (
              <div className="results">
                {hits.map((h, i) => (
                  <button onClick={() => open(h)} key={i}>
                    <small>{h.id}</small>
                    {h.label.slice(0, 90)}
                  </button>
                ))}
                {!hits.length && "No matches"}
              </div>
            )}
          </div>
          <button title="Refresh workspace" onClick={refresh}>
            <RefreshCw size={16} />
          </button>
          <Theme />
          <button
            className="live"
            title="Supervisor API status · refreshes every 15 seconds"
            onClick={() => go("supervisor")}
          >
            <ShieldCheck size={16} /> AI Supervisor{" "}
            <i className={live === "Live" ? "on" : ""} />
            {live}
          </button>
          <button
            aria-label="New Automation"
            className="solid"
            onClick={() => edit(null)}
          >
            <Plus size={17} />
            <span>New Automation</span>
          </button>
        </header>
        <main className="canvas" key={view}>
          {error && (
            <div role="alert" className="warn">
              {error}
              <button onClick={() => tell("")}>Dismiss</button>
            </div>
          )}
          {view !== "overview" && (
            <div className="spread">
              <h1>{views.find((v) => v[0] === view)?.[1]}</h1>
              {view === "supervisor" && (
                <span className="chip">{approvals} pending</span>
              )}
            </div>
          )}
          {view === "overview" && <Overview {...ctx} name={me.name} />}
          {view === "reports" && (
            <>
              <Charts d={d} />
              {studio("Reports")}
            </>
          )}
          {view === "supervisor" && <Supervisor {...ctx} />}
          {view === "activity" && <Feed d={d} />}
          {view === "automations" && <Rules {...ctx} edit={edit} />}
          {view === "canvas" && <Canvas {...ctx} edit={edit} />}
          {view === "inbox" && <Inbox key={focus} {...ctx} initial={focus} />}
          {view === "devices" && studio("Devices")}
          {view === "social" && (
            <>
              {focus && (
                <article className="box">
                  {d.tasks.find((t) => t.id === focus)?.body.text}
                </article>
              )}
              {studio("Content")}
              {tools("repurpose")}
            </>
          )}
          {view === "sales" && (
            <>
              {focus && (
                <article className="box">
                  {d.leads.find((l) => l.id === focus)?.contact_email}
                </article>
              )}
              {studio("Outreach")}
              {tools("sales")}
            </>
          )}
          {view === "seo" && (
            <>
              {tools("seo")}
              {tools("analytics")}
              {studio("Reports")}
            </>
          )}
          {view === "integrations" && (
            <>
              {admin(d) && tools("workflows")}
              {tools("connections")}
              {tools("social")}
            </>
          )}
        </main>
      </div>
      {editing !== undefined && (
        <Editor
          {...ctx}
          rule={editing}
          error={error}
          close={() => edit(undefined)}
        />
      )}
    </div>
  );
}
