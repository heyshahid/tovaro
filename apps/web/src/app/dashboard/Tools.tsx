"use client";
import React, { useState, useEffect } from "react";
import { api, request, base } from "@/lib/api";
import { COPY } from "@/lib/copy";
import { ConnectionsView, ConnectionCard } from "@/components/ConnectionsView";
import { WorkflowsView } from "@/components/WorkflowsView";

type Platform =
  | "facebook"
  | "instagram"
  | "youtube"
  | "linkedin"
  | "x"
  | "tiktok"
  | "whatsapp";

interface Workspace {
  role: string;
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

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: "facebook", label: "Facebook Page" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube Channel" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X (Twitter)" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
];

export function Tools({
  activeWs,
  activeNav,
}: {
  activeWs: Workspace;
  activeNav: string;
}) {
  const [error, report] = useState("");
  const apiBase = base + "/api/v1";

  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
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

  useEffect(() => {
    const path = "/workspaces/" + activeWs.id + "/";
    async function load() {
      if (activeNav === "social") setAccounts(await api(path + "accounts"));
      if (activeNav === "connections")
        setConnections(await api(path + "connections"));
      if (activeNav === "repurpose")
        setRepurposeList(await api(path + "repurpose"));
      if (activeNav === "sales") setLeads(await api(path + "leads"));
      if (activeNav === "seo") setSeoAudits(await api(path + "seo"));
      if (activeNav === "analytics")
        setCompetitors(await api(path + "analytics/competitors"));
      if (activeNav === "workflows") {
        const row = await api(path + "ai-settings");
        if (row) {
          setAiProvider(row.provider);
          setAiModel(row.model);
          setAiConfigured(row.has_api_key || row.provider === "ollama");
        }
      }
    }
    load().catch((e) => report(String(e)));
  }, [activeWs.id, activeNav]);
  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWs || !accountName.trim() || !handle.trim()) return;
    setSaving(true);
    try {
      const res = await request(`${apiBase}/accounts`, {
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

  return (
    <>
      {error && <p role="status">{error}</p>}{" "}
      {activeNav === "connections" && (
        <ConnectionsView
          connections={connections}
          onConnectYouTube={async () => {
            if (!activeWs) return;
            const res = await request(
              `${apiBase}/connections/youtube/start?workspace_id=${activeWs.id}`,
              { method: "POST" },
            );
            if (res.ok) {
              const data = await res.json();
              window.location.href = data.auth_url;
            }
          }}
          onDisconnect={async (accountId) => {
            await request(`${apiBase}/connections/${accountId}/disconnect`, {
              method: "POST",
            });
            if (activeWs) {
              const connRes = await request(
                `${apiBase}/workspaces/${activeWs.id}/connections`,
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
                disabled={saving || !activeWs}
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
                    {acc.is_active ? "Connected" : "Registered only"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {activeNav === "workflows" && (
        <div className="space-y-6">
          {/* AI Model & API Key Form */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWs) return;
              const res = await request(`${apiBase}/ai-settings`, {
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
                onChange={(e) => {
                    setAiProvider(e.target.value);
                    setAiKey("");
                    setAiConfigured(false);
                    setAiModel(e.target.value === "neon" ? "gpt-oss-20b" : "");
                  }}
                className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)]"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="neon">Neon AI Gateway</option>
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
                disabled={aiProvider === "neon"}
                placeholder={aiProvider === "neon" ? "Server credential" : "API Key (optional for Ollama)"}
                value={aiKey}
                onChange={(e) => setAiKey(e.target.value)}
                className="bg-[var(--bg)] border border-[var(--border)] rounded-[6px] px-3 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
              <button
                type="submit"
                disabled={!activeWs}
                className="bg-[var(--accent)] text-white rounded-[6px] px-3 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
              >
                Save AI Settings
              </button>
            </div>
          </form>
        </div>
      )}{" "}
      {activeNav === "seo" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWs || !seoDomain.trim() || !seoKeyword.trim()) return;
              try {
                report("Analyzing...");
                await api("/w/" + activeWs.id + "/audit", {
                  text: seoDomain.includes("://")
                    ? seoDomain.trim()
                    : "https://" + seoDomain.trim(),
                  keyword: seoKeyword,
                });
                setSeoAudits(await api("/workspaces/" + activeWs.id + "/seo"));
                report("Report saved in Studio");
              } catch (e) {
                report(String(e));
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
                disabled={!activeWs}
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
                    GEO score · {s.geo_score ?? "Pending"}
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
              const res = await request(`${apiBase}/leads`, {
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
                disabled={!activeWs}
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
              const res = await request(`${apiBase}/analytics/competitors`, {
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
                disabled={!activeWs}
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
                    Ads · {c.active_ads_count ?? "Unavailable"} · Traffic ·{" "}
                    {c.estimated_monthly_traffic ?? "Unavailable"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* REPURPOSE WORKFLOWS */}
      {activeNav === "repurpose" && (
        <WorkflowsView
          workspace={activeWs?.id || ""}
          workflows={repurposeList}
          onCreate={async (payload) => {
            if (!activeWs) return;
            const res = await request(`${apiBase}/repurpose`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                workspace_id: activeWs.id,
                ...payload,
              }),
            });
            if (res.ok) {
              const created = await res.json();
              setRepurposeList((prev) => [...prev, created]);
            }
          }}
          onToggle={async (id) => {
            const res = await request(`${apiBase}/repurpose/${id}/toggle`, {
              method: "PATCH",
            });
            if (res.ok) {
              const updated = await res.json();
              setRepurposeList((prev) =>
                prev.map((r) => (r.id === updated.id ? updated : r)),
              );
            }
          }}
          onDuplicate={async (id) => {
            const res = await request(`${apiBase}/workflows/${id}/duplicate`, {
              method: "POST",
            });
            if (res.ok && activeWs) {
              const listRes = await request(
                `${apiBase}/workspaces/${activeWs.id}/repurpose`,
              );
              if (listRes.ok) setRepurposeList(await listRes.json());
            }
          }}
          onDelete={async (id) => {
            const res = await request(`${apiBase}/repurpose/${id}`, {
              method: "DELETE",
            });
            if (res.ok) {
              setRepurposeList((prev) => prev.filter((r) => r.id !== id));
            }
          }}

          onManualFetch={async (id) => {
            const res = await request(`${apiBase}/workflows/${id}/fetch`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify([]),
            });
            const result = await res.json();
            report(
              res.ok
                ? "Imported " + result.inserted + " items."
                : result.detail || "Source unavailable",
            );
          }}
        />
      )}
    </>
  );
}
