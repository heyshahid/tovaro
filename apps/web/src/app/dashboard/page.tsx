"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Share2,
  Inbox,
  Workflow,
  Search,
  Send,
  Monitor,
  Plus,
  ChevronDown,
  Check,
  Calendar,
  Kanban,
  FileText,
  Menu,
  X,
  RefreshCw,
  BarChart3,
  Repeat,
  Shield,
  Activity,
  Sun,
  Moon,
} from "lucide-react";
import { COPY } from "@/lib/copy";
import { useApiHealth } from "@/hooks/useApiHealth";
import { ConnectionsView, ConnectionCard } from "@/components/ConnectionsView";

type NavId =
  | "workspace"
  | "connections"
  | "social"
  | "inbox"
  | "workflows"
  | "seo"
  | "sales"
  | "analytics"
  | "repurpose"
  | "auditLog"
  | "jobs"
  | "agent";

type Platform =
  | "facebook"
  | "instagram"
  | "youtube"
  | "linkedin"
  | "x"
  | "tiktok"
  | "whatsapp";

interface Workspace {
  id: string;
  name: string;
  description?: string;
}

interface SocialAccount {
  id: string;
  workspace_id: string;
  platform: Platform;
  account_name: string;
  handle: string;
  is_active: boolean;
}

interface InboxMessage {
  id: string;
  platform: Platform;
  sender: string;
  message_type: string;
  content: string;
  is_read: boolean;
}

interface AutomationRule {
  id: string;
  workspace_id: string;
  name: string;
  trigger: string;
  action: string;
  is_active: boolean;
}

interface SeoAudit {
  id: string;
  domain: string;
  target_keyword: string;
  geo_score: number;
}

interface Lead {
  id: string;
  company: string;
  contact_email: string;
  verified: boolean;
  stage: string;
}

interface CompetitorTrack {
  id: string;
  domain: string;
  ad_platforms: string;
  tracked_tags: string;
  active_ads_count: number;
  estimated_monthly_traffic: string;
}

interface RepurposeWorkflow {
  id: string;
  name: string;
  source_platform: string;
  source_content_type: string;
  destination_platform: string;
  publish_mode: string;
  remove_watermark: boolean;
  burn_captions: boolean;
  is_active: boolean;
  queue_count: number;
}

const NAV_ITEMS: { id: NavId; label: string; icon: React.ElementType }[] = [
  { id: "workspace", label: COPY.nav.workspace, icon: LayoutDashboard },
  { id: "connections", label: "Connections", icon: Share2 },
  { id: "social", label: COPY.nav.social, icon: Share2 },
  { id: "inbox", label: COPY.nav.inbox, icon: Inbox },
  { id: "workflows", label: COPY.nav.workflows, icon: Workflow },
  { id: "seo", label: COPY.nav.seo, icon: Search },
  { id: "sales", label: COPY.nav.sales, icon: Send },
  { id: "analytics", label: COPY.nav.analytics, icon: BarChart3 },
  { id: "repurpose", label: COPY.nav.repurpose, icon: Repeat },
  { id: "auditLog", label: COPY.nav.auditLog, icon: Shield },
  { id: "jobs", label: COPY.nav.jobs, icon: Activity },
  { id: "agent", label: COPY.nav.agent, icon: Monitor },
];

const PAGE_ITEMS = [
  { id: "calendar", label: COPY.nav.calendar, icon: Calendar },
  { id: "board", label: COPY.nav.board, icon: Kanban },
  { id: "notes", label: COPY.nav.notes, icon: FileText },
];

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: "facebook", label: "Facebook Page" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube Channel" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X (Twitter)" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
];

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Home() {
  const { status: apiStatus, healthUrl, baseUrl, retry: retryHealth } =
    useApiHealth();
  const apiBase = `${baseUrl}/api/v1`;

  const [activeNav, setActiveNav] = useState<NavId>("workspace");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Workspaces state
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [wsLoading, setWsLoading] = useState(true);
  const [activeWs, setActiveWs] = useState<Workspace | null>(null);
  const [showWsMenu, setShowWsMenu] = useState(false);
  const [newWsName, setNewWsName] = useState("");

  // Module data
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [inbox, setInbox] = useState<InboxMessage[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [seoAudits, setSeoAudits] = useState<SeoAudit[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorTrack[]>([]);
  const [repurposeList, setRepurposeList] = useState<RepurposeWorkflow[]>([]);
  const [connections, setConnections] = useState<ConnectionCard[]>([]);

  // Form states
  const [platform, setPlatform] = useState<Platform>("facebook");
  const [accountName, setAccountName] = useState("");
  const [handle, setHandle] = useState("");
  const [saving, setSaving] = useState(false);

  const [autoName, setAutoName] = useState("");
  const [autoTrigger, setAutoTrigger] = useState("new_comment");
  const [autoAction, setAutoAction] = useState("ai_reply");

  const [aiProvider, setAiProvider] = useState("gemini");
  const [aiModel, setAiModel] = useState("gemini-2.5-flash");
  const [aiKey, setAiKey] = useState("");
  const [aiConfigured, setAiConfigured] = useState(false);

  const [seoDomain, setSeoDomain] = useState("");
  const [seoKeyword, setSeoKeyword] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [compDomain, setCompDomain] = useState("");
  const [compPlatforms, setCompPlatforms] = useState("Meta, Google");
  const [compTags, setCompTags] = useState("");
  const [repName, setRepName] = useState("");
  const [repSource, setRepSource] = useState("instagram");
  const [repDest, setRepDest] = useState("youtube");
  const [repMode, setRepMode] = useState("auto");
  const [repNoWatermark, setRepNoWatermark] = useState(true);
  const [repCaptions, setRepCaptions] = useState(true);

  const loadWorkspaces = useCallback(async () => {
    setWsLoading(true);
    try {
      const res = await fetch(`${apiBase}/workspaces`, { cache: "no-store" });
      if (!res.ok) {
        setWorkspaces([]);
        setActiveWs(null);
        return;
      }
      const list: Workspace[] = await res.json();
      setWorkspaces(list);
      setActiveWs((prev) =>
        prev && list.some((w) => w.id === prev.id) ? prev : list[0] ?? null
      );
    } catch {
      setWorkspaces([]);
      setActiveWs(null);
    } finally {
      setWsLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    const timer = setTimeout(loadWorkspaces, 0);
    return () => clearTimeout(timer);
  }, [loadWorkspaces]);

  useEffect(() => {
    if (!activeWs) {
      const timer = setTimeout(() => {
        setAccounts([]);
        setInbox([]);
        setAutomations([]);
        setSeoAudits([]);
        setLeads([]);
      }, 0);
      return () => clearTimeout(timer);
    }
    const wsId = activeWs.id;
    async function loadModuleData() {
      try {
        const [accRes, inbRes, autoRes, seoRes, leadRes, compRes, repRes, aiRes, connRes] =
          await Promise.all([
            fetch(`${apiBase}/workspaces/${wsId}/accounts`),
            fetch(`${apiBase}/workspaces/${wsId}/inbox`),
            fetch(`${apiBase}/workspaces/${wsId}/automations`),
            fetch(`${apiBase}/workspaces/${wsId}/seo`),
            fetch(`${apiBase}/workspaces/${wsId}/leads`),
            fetch(`${apiBase}/workspaces/${wsId}/analytics/competitors`),
            fetch(`${apiBase}/workspaces/${wsId}/repurpose`),
            fetch(`${apiBase}/workspaces/${wsId}/ai-settings`),
            fetch(`${apiBase}/workspaces/${wsId}/connections`),
          ]);
        if (accRes.ok) setAccounts(await accRes.json());
        if (inbRes.ok) setInbox(await inbRes.json());
        if (autoRes.ok) setAutomations(await autoRes.json());
        if (seoRes.ok) setSeoAudits(await seoRes.json());
        if (leadRes.ok) setLeads(await leadRes.json());
        if (compRes.ok) setCompetitors(await compRes.json());
        if (repRes.ok) setRepurposeList(await repRes.json());
        if (connRes.ok) setConnections(await connRes.json());
        if (aiRes.ok) {
          const aiData = await aiRes.json();
          if (aiData) {
            setAiProvider(aiData.provider);
            setAiModel(aiData.model);
            setAiConfigured(true);
          } else {
            setAiConfigured(false);
          }
        }
      } catch {
        // Handled by apiStatus
      }
    }
    loadModuleData();
  }, [activeWs, apiBase]);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!newWsName.trim() || apiStatus !== "connected") return;
    const res = await fetch(`${apiBase}/workspaces`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newWsName.trim() }),
    });
    if (res.ok) {
      const ws: Workspace = await res.json();
      setWorkspaces((prev) => [...prev, ws]);
      setActiveWs(ws);
      setNewWsName("");
      setShowWsMenu(false);
    }
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWs || !accountName.trim() || !handle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace_id: activeWs.id,
          platform,
          account_name: accountName.trim(),
          handle: handle.trim(),
        }),
      });
      if (res.ok) {
        const created: SocialAccount = await res.json();
        setAccounts((prev) => [...prev, created]);
        setAccountName("");
        setHandle("");
      }
    } finally {
      setSaving(false);
    }
  }

  // Setup steps computed from real state
  const setupSteps = [
    {
      ...COPY.workspaceHome.steps.workspace,
      done: workspaces.length > 0,
      onAction: () => setShowWsMenu(true),
    },
    {
      ...COPY.workspaceHome.steps.account,
      done: accounts.length > 0,
      onAction: () => setActiveNav("social"),
    },
    {
      ...COPY.workspaceHome.steps.post,
      done: false,
      onAction: () => setActiveNav("social"),
    },
    {
      ...COPY.workspaceHome.steps.model,
      done: aiConfigured,
      onAction: () => setActiveNav("workflows"),
    },
    {
      ...COPY.workspaceHome.steps.teammate,
      done: false,
      onAction: () => setShowWsMenu(true),
    },
  ];
  const completedCount = setupSteps.filter((s) => s.done).length;

  const [todayIndex, setTodayIndex] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTodayIndex((new Date().getDay() + 6) % 7);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeNavLabel =
    NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? COPY.nav.workspace;

  useEffect(() => {
    document.title = `${activeNavLabel} | ${COPY.appName}`;
  }, [activeNavLabel]);
  const breadcrumbWs = wsLoading
    ? COPY.loading
    : activeWs?.name ?? COPY.noWorkspace;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-3 bg-[var(--sidebar)] border-r border-[var(--border-subtle)] w-[232px]">
      <div className="space-y-3">
        {/* Workspace Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowWsMenu((v) => !v)}
            className="w-full h-8 flex items-center justify-between px-2 rounded-[6px] hover:bg-[var(--active-nav)] transition text-[13px] font-medium text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {wsLoading ? (
              <span className="h-3.5 w-28 rounded bg-[var(--active-nav)] animate-pulse" />
            ) : (
              <span className="flex items-center gap-2 truncate">
                <span className="w-5 h-5 rounded-[4px] bg-[var(--active-nav)] border border-[var(--border)] flex items-center justify-center text-[11px] font-semibold shrink-0">
                  {activeWs?.name?.[0]?.toUpperCase() ?? "—"}
                </span>
                <span className="truncate">
                  {activeWs?.name ?? COPY.noWorkspace}
                </span>
              </span>
            )}
            <ChevronDown
              size={16}
              strokeWidth={1.6}
              className="text-[var(--muted)] shrink-0"
            />
          </button>

          {showWsMenu && (
            <div className="absolute left-0 right-0 top-9 z-30 p-2 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-1.5">
              {workspaces.length === 0 ? (
                <div className="px-2 py-1 text-xs text-[var(--muted)]">
                  {COPY.noWorkspace}
                </div>
              ) : (
                workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setActiveWs(ws);
                      setShowWsMenu(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-[6px] text-xs transition ${
                      activeWs?.id === ws.id
                        ? "bg-[var(--active-nav)] text-[var(--text)] font-medium"
                        : "text-[var(--muted)] hover:bg-[var(--active-nav)] hover:text-[var(--text)]"
                    }`}
                  >
                    {ws.name}
                  </button>
                ))
              )}
              <form
                onSubmit={handleCreateWorkspace}
                className="flex gap-1 pt-1.5 border-t border-[var(--border-subtle)]"
              >
                <input
                  type="text"
                  placeholder={COPY.createWorkspace}
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  className="flex-1 min-w-0 bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-2 py-1 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  aria-label={COPY.createWorkspace}
                  className="px-2 py-1 rounded-[6px] bg-[var(--accent)] text-white text-xs font-medium hover:opacity-90"
                >
                  <Plus size={14} strokeWidth={1.6} />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Search Button */}
        <button
          type="button"
          className="w-full h-8 flex items-center justify-between px-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)] transition text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="flex items-center gap-2">
            <Search size={14} strokeWidth={1.6} />
            <span>{COPY.searchPlaceholder}</span>
          </span>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg)] border border-[var(--border-subtle)]">
            {COPY.searchShortcut}
          </kbd>
        </button>

        {/* Modules */}
        <div>
          <div className="text-[11px] font-medium text-[var(--muted)] px-2 mb-1">
            {COPY.nav.modulesLabel}
          </div>
          <nav aria-label="Modules" className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full h-8 flex items-center gap-2.5 px-2 rounded-[6px] text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active
                      ? "bg-[var(--active-nav)] text-[var(--text)] font-medium"
                      : "text-[var(--muted)] hover:bg-[var(--active-nav)]/60 hover:text-[var(--text)]"
                  }`}
                >
                  <Icon size={16} strokeWidth={1.6} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pages */}
        <div>
          <div className="text-[11px] font-medium text-[var(--muted)] px-2 mb-1">
            {COPY.nav.pagesLabel}
          </div>
          <nav aria-label="Pages" className="space-y-0.5">
            {PAGE_ITEMS.map((page) => {
              const Icon = page.icon;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    setActiveNav("workspace");
                    setDrawerOpen(false);
                  }}
                  className="w-full h-8 flex items-center gap-2.5 px-2 rounded-[6px] text-[13px] text-[var(--muted)] hover:bg-[var(--active-nav)]/60 hover:text-[var(--text)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Icon size={16} strokeWidth={1.6} />
                  <span className="truncate">{page.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowWsMenu(true)}
              className="w-full h-8 flex items-center gap-2.5 px-2 rounded-[6px] text-[13px] text-[var(--muted)] hover:bg-[var(--active-nav)]/60 hover:text-[var(--text)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Plus size={16} strokeWidth={1.6} />
              <span>{COPY.nav.newPage}</span>
            </button>
          </nav>
        </div>
      </div>

      {/* User Row */}
      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 px-2 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[var(--active-nav)] border border-[var(--border)] flex items-center justify-center text-[11px] font-medium text-[var(--text)] shrink-0">
            {COPY.user.initials}
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text)] truncate">
              {COPY.user.name}
            </div>
            <div className="text-[11px] text-[var(--muted)] truncate">
              {COPY.user.role}
            </div>
          </div>
        </div>
        <Link
          href="/"
          className="text-[11px] text-[#4F46E5] hover:underline shrink-0"
        >
          View Landing Page
        </Link>
      </div>
    </div>
  );

  return (
    <div
      data-theme={theme}
      className="flex h-screen bg-[var(--bg)] text-[var(--text)] relative overflow-hidden"
    >
      {/* Desktop Sidebar (>= 900px) */}
      <aside className="hidden min-[900px]:block shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (< 900px) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex min-[900px]:hidden">
          <div className="relative z-50">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-black/60"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar 48px */}
        <header className="h-12 shrink-0 border-b border-[var(--border-subtle)] px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setDrawerOpen((v) => !v)}
              className="min-[900px]:hidden p-1.5 rounded-[6px] text-[var(--muted)] hover:bg-[var(--active-nav)] hover:text-[var(--text)]"
            >
              {drawerOpen ? (
                <X size={16} strokeWidth={1.6} />
              ) : (
                <Menu size={16} strokeWidth={1.6} />
              )}
            </button>
            <div className="text-[13px] truncate">
              <span className="text-[var(--muted)]">{breadcrumbWs}</span>
              <span className="text-[var(--muted)] mx-1.5">/</span>
              <span className="font-medium text-[var(--text)]">
                {activeNavLabel}
              </span>
            </div>
          </div>

          {/* API Health Status + Theme Toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)] transition"
            >
              {theme === "light" ? <Moon size={14} strokeWidth={1.6} /> : <Sun size={14} strokeWidth={1.6} />}
            </button>
            {apiStatus === "connected" && (
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-[var(--success)]" />
                {COPY.apiStatus.connected}
              </span>
            )}
            {apiStatus === "checking" && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <span className="w-2 h-2 rounded-full bg-[var(--muted)] animate-pulse" />
                {COPY.apiStatus.checking}
              </span>
            )}
            {apiStatus === "offline" && (
              <button
                type="button"
                title={healthUrl}
                onClick={() => {
                  retryHealth();
                  loadWorkspaces();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium hover:bg-amber-100 transition"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Offline / Local Mode
                <RefreshCw size={11} strokeWidth={1.6} />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto relative z-10">
          <div className="w-full px-8 py-6">

            {/* WORKSPACE HOME */}
            {activeNav === "workspace" && (
              <div className="space-y-6">
                {/* Hero Header + Raycast-style Command Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
                      Command Center
                    </h1>
                    <p className="text-[13px] text-[var(--muted)] mt-0.5">
                      {COPY.workspaceHome.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className="h-9 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-3 transition shadow-sm"
                    >
                      <Search size={14} strokeWidth={1.6} />
                      <span>Search anything or press Ctrl+K</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav("social")}
                      className="h-9 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-[13px] font-medium text-[var(--text)] hover:bg-[var(--border-subtle)] transition shadow-sm"
                    >
                      + Connect Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowWsMenu(true)}
                      className="h-9 px-4 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-[13px] font-medium text-white shadow-sm transition"
                    >
                      + New Campaign
                    </button>
                  </div>
                </div>

                {/* Auto-Distribution & Workflow Hub Banner */}
                <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[0_4px_20px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Auto-Distribution & Workflow Hub
                    </div>
                    <div className="text-sm font-semibold text-[var(--text)] mt-0.5">
                      1 Source → 6 Platforms Auto-Published
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="px-2.5 py-1 rounded-full bg-[#FF0000]/10 text-[#FF0000] border border-[#FF0000]/20">YouTube</span>
                    <span className="text-[var(--muted)]">→</span>
                    <span className="px-2.5 py-1 rounded-full bg-[#E1306C]/10 text-[#E1306C] border border-[#E1306C]/20">Instagram</span>
                    <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-700 border border-cyan-500/20">TikTok</span>
                    <span className="px-2.5 py-1 rounded-full bg-[#0A66C2]/10 text-[#0A66C2] border border-[#0A66C2]/20">LinkedIn</span>
                    <span className="px-2.5 py-1 rounded-full bg-[#1877F2]/10 text-[#1877F2] border border-[#1877F2]/20">Facebook</span>
                  </div>
                </div>

                {/* 4-Column KPI Metric Cards with Area-Fill Mini-Sparklines */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    { label: "Connected Accounts", value: accounts.length, tag: "Social", badgeCls: "bg-indigo-50 text-indigo-700", color: "#4F46E5", pts: "0,24 20,18 40,20 60,10 80,14 100,4" },
                    { label: "Scheduled Posts", value: repurposeList.length, tag: "Queue", badgeCls: "bg-rose-50 text-rose-700", color: "#E11D48", pts: "0,20 20,22 40,14 60,16 80,8 100,6" },
                    { label: "Active Workflows", value: automations.filter((a) => a.is_active).length, tag: "Live", badgeCls: "bg-emerald-50 text-emerald-700", color: "#10B981", pts: "0,22 20,16 40,18 60,12 80,6 100,4" },
                    { label: "Leads Reached", value: leads.length, tag: "Outreach", badgeCls: "bg-amber-50 text-amber-700", color: "#D97706", pts: "0,26 20,20 40,15 60,17 80,9 100,5" },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[0_1px_3px_rgba(15,23,42,0.05),0_8px_24px_rgba(15,23,42,0.03)] flex items-end justify-between gap-3"
                    >
                      <div>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${kpi.badgeCls}`}>
                          {kpi.tag}
                        </span>
                        <div className="text-xs text-[var(--muted)] mt-2.5">{kpi.label}</div>
                        <div className="text-2xl font-semibold text-[var(--text)] mt-0.5">{kpi.value}</div>
                      </div>
                      <svg width="88" height="28" viewBox="0 0 100 28" fill="none" aria-hidden="true">
                        <polygon
                          points={`0,28 ${kpi.pts} 100,28`}
                          fill={kpi.color}
                          fillOpacity="0.14"
                        />
                        <polyline
                          points={kpi.pts}
                          stroke={kpi.color}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  ))}
                </div>

                {/* Main Split Section: 60% Left | 40% Right */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-6">
                    {/* Interactive Onboarding Checklist with Progress Bar */}
                    <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                      <div className="p-5 border-b border-[var(--border)] space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-semibold text-[var(--text)]">
                            {COPY.workspaceHome.setupTitle}
                          </h2>
                          <span className="text-xs text-[var(--muted)]">
                            {completedCount} {COPY.workspaceHome.setupCompleteSuffix}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#4F46E5] transition-all"
                            style={{ width: `${(completedCount / 5) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div className="divide-y divide-[var(--border-subtle)]">
                        {setupSteps.map((step, idx) => (
                          <div
                            key={step.title}
                            className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--border-subtle)]/60 transition"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5 border ${
                                  step.done
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                    : "bg-indigo-50 border-indigo-200 text-indigo-700"
                                }`}
                              >
                                {step.done ? <Check size={12} strokeWidth={2} /> : idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-[var(--text)]">
                                  {step.title}
                                </div>
                                <div className="text-xs text-[var(--muted)]">
                                  {step.description}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              {!step.done && (
                                <button
                                  type="button"
                                  onClick={step.onAction}
                                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:bg-[var(--border-subtle)] transition"
                                >
                                  {step.action}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Visual Weekly Content & Automation Timeline */}
                    <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-[var(--text)]">
                          {COPY.workspaceHome.thisWeekTitle}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveNav("social")}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:bg-[var(--border-subtle)] transition"
                        >
                          {COPY.schedulePost}
                        </button>
                      </div>
                      <div className="grid grid-cols-7 gap-2 mb-3">
                        {WEEK_DAYS.map((day, idx) => (
                          <div
                            key={day}
                            className={`p-2.5 rounded-xl border text-center text-xs ${
                              idx === todayIndex
                                ? "font-semibold text-white border-[#4F46E5] bg-[#4F46E5]"
                                : "text-[var(--muted)] border-[var(--border)] bg-[var(--bg)]"
                            }`}
                          >
                            {day}
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-[var(--muted)]">
                        {COPY.workspaceHome.noPostsScheduled}
                      </p>
                    </section>
                  </div>

                  {/* Right Column (40%): Live AI Agent Monitor + Activity Feed */}
                  <div className="lg:col-span-5 space-y-6">
                    <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] space-y-3">
                      <h2 className="text-sm font-semibold text-[var(--text)]">
                        Active Workflows
                      </h2>
                      {[
                        { name: "Desktop Assistant", role: "Windows Screen & Voice", active: true },
                        { name: "Social Publisher", role: "Auto-Reply & Repurpose", active: automations.some((a) => a.is_active) },
                        { name: "Outreach Engine", role: "Lead Verification & Email", active: leads.length > 0 },
                      ].map((bot) => (
                        <div
                          key={bot.name}
                          className="flex items-center justify-between p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
                        >
                          <div>
                            <div className="text-[13px] font-medium text-[var(--text)]">{bot.name}</div>
                            <div className="text-xs text-[var(--muted)]">{bot.role}</div>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                bot.active
                                  ? "bg-emerald-500"
                                  : "bg-slate-300"
                              }`}
                            />
                            {bot.active ? "Active" : "Standby"}
                          </span>
                        </div>
                      ))}
                    </section>

                    <aside className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
                      <h2 className="text-sm font-semibold text-[var(--text)] mb-2">
                        {COPY.workspaceHome.activityTitle}
                      </h2>
                      <p className="text-xs text-[var(--muted)]">
                        {COPY.workspaceHome.noActivity}
                      </p>
                    </aside>
                  </div>
                </div>
              </div>
            )}

            {/* CONNECTIONS */}
            {activeNav === "connections" && (
              <ConnectionsView
                connections={connections}
                onConnectYouTube={async () => {
                  if (!activeWs) return;
                  const res = await fetch(
                    `${apiBase}/connections/youtube/start?workspace_id=${activeWs.id}`,
                    { method: "POST" }
                  );
                  if (res.ok) {
                    const data = await res.json();
                    window.location.href = data.auth_url;
                  }
                }}
                onDisconnect={async (accountId) => {
                  await fetch(`${apiBase}/connections/${accountId}/disconnect`, {
                    method: "POST",
                  });
                  if (activeWs) {
                    const connRes = await fetch(
                      `${apiBase}/workspaces/${activeWs.id}/connections`
                    );
                    if (connRes.ok) setConnections(await connRes.json());
                  }
                }}
              />
            )}

            {/* SOCIAL HUB */}
            {activeNav === "social" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddAccount}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.socialHub.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-4 gap-2.5">
                    <select
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value as Platform)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder={COPY.socialHub.namePlaceholder}
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <input
                      type="text"
                      placeholder={COPY.socialHub.handlePlaceholder}
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <button
                      type="submit"
                      disabled={saving || apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {saving
                        ? COPY.socialHub.addingButton
                        : COPY.socialHub.addButton}
                    </button>
                  </div>
                </form>

                {accounts.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    <div className="font-medium text-[var(--text)] mb-1">
                      {COPY.socialHub.emptyTitle}
                    </div>
                    {COPY.socialHub.emptyAction}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {acc.account_name}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {acc.platform.toUpperCase()} · {acc.handle}
                          </div>
                        </div>
                        <span className="text-xs text-[var(--success)]">
                          {COPY.socialHub.activeBadge}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* UNIFIED INBOX */}
            {activeNav === "inbox" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.inbox.title}
                  </h2>
                  <button
                    type="button"
                    disabled={!activeWs || apiStatus !== "connected"}
                    onClick={async () => {
                      if (!activeWs) return;
                      const res = await fetch(`${apiBase}/inbox`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          id: crypto.randomUUID(),
                          workspace_id: activeWs.id,
                          account_id: accounts[0]?.id ?? "demo-acc",
                          platform: accounts[0]?.platform ?? "instagram",
                          sender: "@alex_morgan",
                          message_type: "dm",
                          content: "Hi! Could you share pricing and availability?",
                          is_read: false,
                        }),
                      });
                      if (res.ok) {
                        const created: InboxMessage = await res.json();
                        setInbox((prev) => [created, ...prev]);
                      }
                    }}
                    className="px-3 py-1.5 rounded-[6px] bg-[var(--accent)] text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {COPY.inbox.simulateButton}
                  </button>
                </div>

                {inbox.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.inbox.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {inbox.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-xs text-[var(--muted)]">
                            {m.platform.toUpperCase()} · {m.sender} ({m.message_type})
                          </div>
                          <div className="text-[13px] text-[var(--text)] mt-0.5">
                            {m.content}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (m.is_read) return;
                            const res = await fetch(`${apiBase}/inbox/${m.id}/read`, {
                              method: "PATCH",
                            });
                            if (res.ok) {
                              setInbox((prev) =>
                                prev.map((i) =>
                                  i.id === m.id ? { ...i, is_read: true } : i
                                )
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
                        >
                          {m.is_read ? COPY.inbox.read : COPY.inbox.markRead}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* AUTOMATIONS */}
            {activeNav === "workflows" && (
              <div className="space-y-6">
                {/* AI Model & API Key Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs) return;
                    const res = await fetch(`${apiBase}/ai-settings`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        provider: aiProvider,
                        model: aiModel.trim() || "gemini-2.5-flash",
                        api_key: aiKey.trim() || null,
                      }),
                    });
                    if (res.ok) {
                      setAiConfigured(true);
                      setAiKey("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13px] font-semibold text-[var(--text)]">
                      AI Model & API Key
                    </h2>
                    {aiConfigured && (
                      <span className="text-xs text-[var(--success)]">
                        Configured
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-4 gap-2.5">
                    <select
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="gemini">Google Gemini</option>
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic Claude</option>
                      <option value="ollama">Local Ollama</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Model (e.g. gemini-2.5-flash)"
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <input
                      type="password"
                      placeholder="API Key (optional for Ollama)"
                      value={aiKey}
                      onChange={(e) => setAiKey(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                    />
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      Save AI Settings
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs || !autoName.trim()) return;
                    const res = await fetch(`${apiBase}/automations`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        name: autoName.trim(),
                        trigger: autoTrigger,
                        action: autoAction,
                      }),
                    });
                    if (res.ok) {
                      const created: AutomationRule = await res.json();
                      setAutomations((prev) => [...prev, created]);
                      setAutoName("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.automations.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder={COPY.automations.namePlaceholder}
                      value={autoName}
                      onChange={(e) => setAutoName(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <select
                      value={autoTrigger}
                      onChange={(e) => setAutoTrigger(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="new_comment">When: New comment</option>
                      <option value="new_dm">When: New DM</option>
                      <option value="new_lead">When: New lead</option>
                      <option value="schedule_daily">When: Daily schedule</option>
                    </select>
                    <select
                      value={autoAction}
                      onChange={(e) => setAutoAction(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="ai_reply">Then: AI auto-reply</option>
                      <option value="send_email">Then: Send cold email</option>
                      <option value="publish_post">Then: Publish post</option>
                      <option value="notify_whatsapp">Then: Notify WhatsApp</option>
                    </select>
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {COPY.automations.createButton}
                    </button>
                  </div>
                </form>

                {automations.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.automations.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {automations.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center justify-between p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {rule.name}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {rule.trigger} → {rule.action}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `${apiBase}/automations/${rule.id}/toggle`,
                              { method: "PATCH" }
                            );
                            if (res.ok) {
                              const updated: AutomationRule = await res.json();
                              setAutomations((prev) =>
                                prev.map((r) => (r.id === updated.id ? updated : r))
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
                        >
                          {rule.is_active
                            ? COPY.automations.active
                            : COPY.automations.paused}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SEO / GEO */}
            {activeNav === "seo" && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs || !seoDomain.trim() || !seoKeyword.trim()) return;
                    const res = await fetch(`${apiBase}/seo`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        domain: seoDomain.trim(),
                        target_keyword: seoKeyword.trim(),
                      }),
                    });
                    if (res.ok) {
                      const created: SeoAudit = await res.json();
                      setSeoAudits((prev) => [...prev, created]);
                      setSeoDomain("");
                      setSeoKeyword("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.seo.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder={COPY.seo.domainPlaceholder}
                      value={seoDomain}
                      onChange={(e) => setSeoDomain(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <input
                      type="text"
                      placeholder={COPY.seo.keywordPlaceholder}
                      value={seoKeyword}
                      onChange={(e) => setSeoKeyword(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {COPY.seo.runButton}
                    </button>
                  </div>
                </form>

                {seoAudits.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.seo.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {seoAudits.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {s.domain}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {s.target_keyword}
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text)]">
                          GEO Score: {s.geo_score}/100
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SALES & OUTREACH */}
            {activeNav === "sales" && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs || !leadCompany.trim() || !leadEmail.trim()) return;
                    const res = await fetch(`${apiBase}/leads`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        company: leadCompany.trim(),
                        contact_email: leadEmail.trim(),
                        channel: "email",
                      }),
                    });
                    if (res.ok) {
                      const created: Lead = await res.json();
                      setLeads((prev) => [...prev, created]);
                      setLeadCompany("");
                      setLeadEmail("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.sales.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder={COPY.sales.companyPlaceholder}
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <input
                      type="email"
                      placeholder={COPY.sales.emailPlaceholder}
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {COPY.sales.addButton}
                    </button>
                  </div>
                </form>

                {leads.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.sales.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {leads.map((l) => (
                      <div
                        key={l.id}
                        className="flex items-center justify-between p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {l.company}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {l.contact_email}
                          </div>
                        </div>
                        <span className="text-xs text-[var(--success)]">
                          {l.verified ? "Verified" : "Pending"} · {l.stage}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ANALYTICS & COMPETITORS */}
            {activeNav === "analytics" && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs || !compDomain.trim()) return;
                    const res = await fetch(`${apiBase}/analytics/competitors`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        domain: compDomain.trim(),
                        ad_platforms: compPlatforms.trim() || "Meta, Google",
                        tracked_tags: compTags.trim(),
                      }),
                    });
                    if (res.ok) {
                      const created: CompetitorTrack = await res.json();
                      setCompetitors((prev) => [...prev, created]);
                      setCompDomain("");
                      setCompTags("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.analytics.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder={COPY.analytics.domainPlaceholder}
                      value={compDomain}
                      onChange={(e) => setCompDomain(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <input
                      type="text"
                      placeholder={COPY.analytics.platformsPlaceholder}
                      value={compPlatforms}
                      onChange={(e) => setCompPlatforms(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                    />
                    <input
                      type="text"
                      placeholder={COPY.analytics.tagsPlaceholder}
                      value={compTags}
                      onChange={(e) => setCompTags(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                    />
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {COPY.analytics.trackButton}
                    </button>
                  </div>
                </form>

                {competitors.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.analytics.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {competitors.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {c.domain}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            Ads: {c.ad_platforms}
                            {c.tracked_tags ? ` · Tags: ${c.tracked_tags}` : ""}
                          </div>
                        </div>
                        <div className="text-xs text-[var(--text)]">
                          {c.active_ads_count} active ads · {c.estimated_monthly_traffic} visits/mo
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* REPURPOSE WORKFLOWS */}
            {activeNav === "repurpose" && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWs || !repName.trim()) return;
                    const res = await fetch(`${apiBase}/repurpose`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        workspace_id: activeWs.id,
                        name: repName.trim(),
                        source_platform: repSource,
                        source_content_type: "Reels / Shorts",
                        destination_platform: repDest,
                        publish_mode: repMode,
                        remove_watermark: repNoWatermark,
                        burn_captions: repCaptions,
                      }),
                    });
                    if (res.ok) {
                      const created: RepurposeWorkflow = await res.json();
                      setRepurposeList((prev) => [...prev, created]);
                      setRepName("");
                    }
                  }}
                  className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-3"
                >
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.repurpose.formTitle}
                  </h2>
                  <div className="grid grid-cols-1 min-[900px]:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder={COPY.repurpose.namePlaceholder}
                      value={repName}
                      onChange={(e) => setRepName(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
                      required
                    />
                    <select
                      value={repSource}
                      onChange={(e) => setRepSource(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="instagram">Source: Instagram</option>
                      <option value="tiktok">Source: TikTok</option>
                      <option value="youtube">Source: YouTube</option>
                      <option value="facebook">Source: Facebook</option>
                      <option value="drive">Source: Google Drive</option>
                    </select>
                    <select
                      value={repDest}
                      onChange={(e) => setRepDest(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="youtube">Dest: YouTube Shorts</option>
                      <option value="instagram">Dest: Instagram Reels</option>
                      <option value="facebook">Dest: Facebook Reels</option>
                      <option value="linkedin">Dest: LinkedIn</option>
                      <option value="tiktok">Dest: TikTok</option>
                    </select>
                    <select
                      value={repMode}
                      onChange={(e) => setRepMode(e.target.value)}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
                    >
                      <option value="auto">Mode: Auto-publish</option>
                      <option value="scheduled">Mode: Scheduled</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-4 text-xs text-[var(--muted)]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={repNoWatermark}
                          onChange={(e) => setRepNoWatermark(e.target.checked)}
                          className="accent-[var(--accent)]"
                        />
                        {COPY.repurpose.removeWatermark}
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={repCaptions}
                          onChange={(e) => setRepCaptions(e.target.checked)}
                          className="accent-[var(--accent)]"
                        />
                        {COPY.repurpose.burnCaptions}
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={apiStatus !== "connected" || !activeWs}
                      className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {COPY.repurpose.createButton}
                    </button>
                  </div>
                </form>

                {repurposeList.length === 0 ? (
                  <div className="p-6 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--muted)]">
                    {COPY.repurpose.empty}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {repurposeList.map((wf) => (
                      <div
                        key={wf.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-[8px] border border-[var(--border)] bg-[var(--panel)]"
                      >
                        <div>
                          <div className="text-[13px] font-medium text-[var(--text)]">
                            {wf.name}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {wf.source_platform.toUpperCase()} →{" "}
                            {wf.destination_platform.toUpperCase()} ·{" "}
                            {wf.publish_mode}
                            {wf.remove_watermark ? " · No watermark" : ""}
                            {wf.burn_captions ? " · Captions" : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `${apiBase}/repurpose/${wf.id}/toggle`,
                              { method: "PATCH" }
                            );
                            if (res.ok) {
                              const updated: RepurposeWorkflow = await res.json();
                              setRepurposeList((prev) =>
                                prev.map((r) =>
                                  r.id === updated.id ? updated : r
                                )
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
                        >
                          {wf.is_active
                            ? COPY.repurpose.active
                            : COPY.repurpose.paused}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* AUDIT LOG (OWNER) */}
            {activeNav === "auditLog" && (
              <div className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-2">
                <h2 className="text-[13px] font-semibold text-[var(--text)]">
                  {COPY.auditLog.title}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {COPY.auditLog.empty}
                </p>
              </div>
            )}

            {/* JOBS (OWNER) */}
            {activeNav === "jobs" && (
              <div className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-2">
                <h2 className="text-[13px] font-semibold text-[var(--text)]">
                  {COPY.jobs.title}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {COPY.jobs.empty}
                </p>
              </div>
            )}

            {/* DESKTOP AGENT */}
            {activeNav === "agent" && (
              <div className="p-4 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    {COPY.agent.title}
                  </h2>
                  <span className="text-xs text-[var(--muted)]">
                    {COPY.agent.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {COPY.agent.description}
                </p>
              </div>
            )}

            <footer className="mt-12 pt-4 border-t border-white/[0.06] flex flex-wrap gap-4 text-xs text-[var(--muted)]">
              <a href="/privacy" className="hover:text-white">Privacy Policy</a>
              <a href="/terms" className="hover:text-white">Terms of Service</a>
              <a href="/data-deletion" className="hover:text-white">Data Deletion</a>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
