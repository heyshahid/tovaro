"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, FormEvent } from "react";
import { api, base, request } from "@/lib/api";
import { Providers, Resources } from "./Site";
type Person = {
  name: string;
  id: string;
  role: string;
  email: string;
  is_verified: boolean;
};
type Task = {
  id: string;
  kind: string;
  body: {
    text: string;
    channel: string;
    action: string;
    domain: string;
    score: number;
  };
  state: string;
  due: number;
  result: string;
  created: number;
};
type Studio = {
  tasks: Task[];
  paused: boolean;
  live: boolean;
  delivery: boolean;
  devices: { id: string; state: string }[];
  leads: {
    id: string;
    contact_email: string;
    stage: string;
    verified: boolean;
  }[];
  threads: {
    id: string;
    status: string;
    tags: string;
    notes: string;
    assigned: string;
  }[];
  messages: {
    id: string;
    thread_id: string;
    content: string;
    sender: string;
    is_read: boolean;
  }[];
};
type Bill = { tier: string; quota: number; brand: string; customer: boolean };
const menu = [
  "dashboard",
  "studio",
  "account",
  "account/team",
  "account/security",
  "account/billing",
  "client-portal",
];
export default function Workspace({ mode }: { mode: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Person>();
  const [spaces, setSpaces] = useState<Person[]>([]);
  const [selected, select] = useState("");
  const [notice, tell] = useState("");
  const [invite, setInvite] = useState("");
  const [reload, refresh] = useState(0);
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    if (token && mode === "onboarding") sessionStorage.invite = token;
    api("/auth/me")
      .then(async (person) => {
        setMe(person);
        setInvite(sessionStorage.invite || "");
        const items: Person[] = await api("/workspaces");
        setSpaces(items);
        const id =
          items.find((s) => s.id === localStorage.workspace)?.id ||
          items[0]?.id ||
          "";
        select(id);
        localStorage.workspace = id;
      })
      .catch((err) => {
        if (String(err).includes("Not authenticated"))
          router.replace("/signin");
        else tell(String(err));
      });
  }, [mode, router, reload]);
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const item = await api("/workspaces", {
        name: new FormData(e.currentTarget).get("name"),
      });
      localStorage.workspace = item.id;
      refresh((i) => i + 1);
      tell("Workspace created");
    } catch (err) {
      tell(String(err));
    }
  }
  return (
    <main className="paper workspace">
      <div className="resources">
        {menu.map((k) => (
          <Link key={k} href={"/" + k}>
            {k.split("/").pop()?.replace("-", " ")}
          </Link>
        ))}
      </div>
      <h1>{mode.split("/").pop()?.replace("-", " ")}</h1>
      <p role="status">{notice}</p>
      {me && (
        <>
          <p>
            {me.name} · {me.email} ·{" "}
            {me.is_verified ? "Verified" : "Verification required"}
          </p>
          {!me.is_verified && (
            <button
              onClick={() =>
                api("/auth/resend", {})
                  .then((r) => tell(r.status))
                  .catch((e) => tell(String(e)))
              }
            >
              Resend verification email
            </button>
          )}
          {(mode === "account/security" || mode === "account") && (
            <section>
              <Providers link />
              <div className="resources">
                <Link href="/forgot-password">Reset password</Link>
                <Link href="/data-deletion">Delete account</Link>
                <button
                  onClick={() =>
                    api("/auth/logout", {})
                      .then(() => router.replace("/signin"))
                      .catch((e) => tell(String(e)))
                  }
                >
                  Log out
                </button>
              </div>
            </section>
          )}
          {invite && (
            <button
              onClick={() =>
                api("/accept", { token: invite })
                  .then((r) => {
                    delete sessionStorage.invite;
                    localStorage.workspace = r.workspace;
                    history.replaceState(null, "", location.pathname);
                    refresh((n) => n + 1);
                  })
                  .catch((e) => tell(String(e)))
              }
            >
              Accept workspace invitation
            </button>
          )}
          {(!spaces.length || ["account", "onboarding"].includes(mode)) && (
            <form onSubmit={create}>
              <input name="name" required placeholder="Workspace name" />
              <button>Create workspace</button>
            </form>
          )}
          {selected && (
            <>
              <label>
                Workspace{" "}
                <select
                  value={selected}
                  onChange={(e) => {
                    localStorage.workspace = e.target.value;
                    select(e.target.value);
                  }}
                >
                  {spaces.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name} · {s.role}
                    </option>
                  ))}
                </select>
              </label>
              <Panel
                key={selected + mode}
                w={selected}
                mode={mode}
                me={me}
                role={spaces.find((s) => s.id === selected)?.role || ""}
              />
            </>
          )}
        </>
      )}
      <Resources />
    </main>
  );
}
export function Panel({
  section,
  onChange,
  w,
  mode,
  me,
  role,
}: {
  section?: string;
  onChange?: () => void;
  w: string;
  mode: string;
  me: Person;
  role: string;
}) {
  const root = "/w/" + w;
  const [stamp, refresh] = useState(0);
  const [info, tell] = useState("");
  const [team, setTeam] = useState<Person[]>([]);
  const [studio, setStudio] = useState<Studio>();
  const [bill, setBill] = useState<Bill>();
  const [portal, setPortal] = useState<{
    brand: string;
    published: { body: string }[];
  }>();
  const [audit, setAudit] = useState<{ action: string; created_at: string }[]>(
    [],
  );
  const [source, setSource] = useState("");
  const [filter, setFilter] = useState("All");
  const [week, setWeek] = useState(0);
  const [start] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime() / 1000;
  });
  useEffect(() => {
    async function load() {
      if (mode === "client-portal") {
        setPortal(await api(root + "/portal"));
        return;
      }
      if (role === "Client") return;
      if (mode === "account/billing") setBill(await api(root + "/billing"));
      if (mode === "studio" || mode === "account/team")
        setTeam(await api(root + "/team"));
      if (mode === "studio") {
        const imported = sessionStorage.getItem("source:" + w);
        if (imported) {
          setSource(imported);
          sessionStorage.removeItem("source:" + w);
        }
        setStudio(await api(root + "/studio"));
        if (role === "Owner")
          setAudit(await api("/workspaces/" + w + "/audit-logs"));
      }
    }
    load().catch((e) => tell(String(e)));
  }, [root, mode, stamp, w, role]);
  async function run(path: string, data: unknown = {}, method = "POST") {
    tell("Working…");
    try {
      const r = await api(
        path.startsWith("!") ? path.slice(1) : root + path,
        data,
        method,
      );
      if (r.url) {
        window.location.assign(r.url);
        return;
      }
      onChange?.();
      tell(
        r.pairing_code
          ? "Pair within five minutes · " + r.pairing_code
          : r.status || JSON.stringify(r),
      );
      refresh((i) => i + 1);
    } catch (e) {
      tell(String(e));
    }
  }
  function form(path: string, extra: Record<string, unknown> = {}) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const data = Object.fromEntries(fields);
      if (fields.has("due"))
        extra.due = Math.floor(Date.parse(String(data.due)) / 1000);
      if (path === "/campaign") {
        if (
          !confirm(
            "Submit campaign for the selected recipients under the current safety policy?",
          )
        )
          return;
        extra.recipients = fields.getAll("recipients");
      }
      void run(path, { ...data, ...extra });
    };
  }
  const begin = start + week * 604800;
  return (
    <>
      <p className="notice" role="status">
        {info}
      </p>
      {role === "Client" && mode !== "client-portal" && (
        <Link href="/client-portal">Open client portal</Link>
      )}
      {portal && (
        <section>
          <h2>{portal.brand || "Published content"}</h2>
          {portal.published.map((p, i) => (
            <p key={i}>{JSON.parse(p.body).text}</p>
          ))}
          {!portal.published.length && "No published content yet."}
        </section>
      )}
      {mode === "account/team" && (
        <section>
          <h2>Members</h2>
          {team.map((m) => (
            <p key={m.id}>
              {m.name} · {m.role}{" "}
              {role === "Owner" && m.role !== "Owner" && (
                <select
                  aria-label={"Role for " + m.name}
                  value={m.role}
                  onChange={(e) =>
                    run("/team/" + m.id + "/" + e.target.value, {}, "PATCH")
                  }
                >
                  <option>Admin</option>
                  <option>Member</option>
                  <option>Client</option>
                </select>
              )}
              {m.role !== "Owner" &&
                (role === "Owner" ||
                  (role === "Admin" && m.role !== "Admin")) && (
                  <button
                    onClick={() => {
                      if (confirm("Remove this member?"))
                        run("/team/" + m.id, undefined, "DELETE");
                    }}
                  >
                    Remove
                  </button>
                )}
            </p>
          ))}
          {["Owner", "Admin"].includes(role) && (
            <form onSubmit={form("/invite")}>
              <input
                type="email"
                name="email"
                required
                placeholder="Teammate email"
              />
              <select name="role">
                <option>Member</option>
                {role === "Owner" && <option>Admin</option>}
                <option>Client</option>
              </select>
              <button>Invite</button>
            </form>
          )}
        </section>
      )}
      {bill && (
        <section>
          <h2>
            {bill.tier} · {bill.quota} approved posts per rolling 30 days
          </h2>
          {role === "Owner" && (
            <div className="resources">
              {bill.tier === "free" && (
                <>
                  <button onClick={() => run("/billing/pro")}>
                    Pro · $29/month
                  </button>
                  <button onClick={() => run("/billing/agency")}>
                    Agency · $79/month
                  </button>
                </>
              )}
              {bill.customer && (
                <button onClick={() => run("/billing/portal")}>
                  Billing portal
                </button>
              )}
            </div>
          )}
          {bill.tier === "agency" && (
            <form onSubmit={form("/brand")}>
              <input
                name="name"
                defaultValue={bill.brand || ""}
                placeholder="Client portal heading"
                required
              />
              <button>Save branding</button>
            </form>
          )}
        </section>
      )}
      {studio && (
        <>
          {(!section || section === "") && (
            <div className="resources">
              <button onClick={() => refresh((n) => n + 1)}>Refresh</button>
              {[
                "Content",
                "Inbox",
                "Outreach",
                "Reports",
                "Devices",
                "History",
              ].map((x) => (
                <a key={x} href={"#" + x}>
                  {x}
                </a>
              ))}
            </div>
          )}
          {(!section || section === "Content") && (
            <section id="Content">
              <h2>Content calendar</h2>
              <p>
                {studio.delivery
                  ? "Adapter configured"
                  : "Delivery unavailable · review drafts locally"}
              </p>
              <div className="resources">
                <button onClick={() => setWeek(week - 1)}>Previous</button>
                <button onClick={() => setWeek(week + 1)}>Next week</button>
              </div>
              <div className="days">
                {Array.from({ length: 7 }, (_, i) => {
                  const d = begin + i * 86400;
                  return (
                    <article key={d}>
                      {new Date(d * 1000).toLocaleDateString(undefined, {
                        weekday: "short",
                        day: "numeric",
                      })}
                      {studio.tasks
                        .filter(
                          (t) =>
                            t.kind === "publish" &&
                            t.state !== "draft" &&
                            t.due >= d &&
                            t.due < d + 86400,
                        )
                        .map((t) => (
                          <p key={t.id}>
                            {t.body.channel} · {t.state}
                          </p>
                        ))}
                    </article>
                  );
                })}
              </div>
              <label>
                Transcribe media · up to 9.5 MB
                <input
                  type="file"
                  accept=".mp4,.webm,.mp3,.wav"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const body = new FormData();
                    body.append("file", file);
                    tell("Transcribing…");
                    try {
                      const r = await request(
                        base + "/api/v1" + root + "/transcribe",
                        { method: "POST", body },
                      );
                      const d = await r.json();
                      if (!r.ok) throw Error(d.detail);
                      setSource(d.text);
                      tell("Transcript ready");
                    } catch (err) {
                      tell(String(err));
                    }
                  }}
                />
              </label>
              <textarea
                aria-label="Source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Paste a brief, transcript or public HTTPS page"
              />
              <button
                disabled={!source.trim()}
                onClick={() => run("/generate", { text: source })}
              >
                Generate platform drafts
              </button>
              {studio.tasks
                .filter((t) => t.state === "draft")
                .map((t) => (
                  <form key={t.id} onSubmit={form("/approve/" + t.id)}>
                    <strong>
                      {t.kind} · {t.body.channel}
                    </strong>
                    <textarea name="text" required defaultValue={t.body.text} />
                    <label>
                      Local delivery time{" "}
                      <input name="due" type="datetime-local" required />
                    </label>
                    <button
                      type="button"
                      onClick={(e) => {
                        const f = e.currentTarget.form;
                        if (f)
                          run(
                            "/draft/" + t.id,
                            { text: new FormData(f).get("text") },
                            "PATCH",
                          );
                      }}
                    >
                      Save edits
                    </button>
                    <button disabled={!studio.delivery}>
                      Approve and schedule
                    </button>
                  </form>
                ))}
            </section>
          )}
          {(!section || section === "Inbox") && (
            <section id="Inbox">
              <h2>Inbox</h2>
              <select
                aria-label="Filter threads"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All", "Unread", "Mine", "Open", "Pending", "Resolved"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
              {!studio.threads.length && <p>No conversations received.</p>}
              {studio.threads.map((t) => {
                const messages = studio.messages.filter(
                  (m) => m.thread_id === t.id,
                );
                if (!(
                  filter === "All" ||
                  filter === t.status ||
                  (filter === "Unread" && messages.some((m) => !m.is_read)) ||
                  (filter === "Mine" && t.assigned === me.id)
                ))
                  return null;
                return (
                  <article key={t.id}>
                    {messages.map((m) => (
                      <p key={m.id}>
                        {m.is_read ? "" : "● "}
                        {m.sender} · {m.content}
                      </p>
                    ))}
                    <form onSubmit={form("/thread/" + t.id)}>
                      <select name="assigned" defaultValue={t.assigned || ""}>
                        <option value="">Unassigned</option>
                        {team
                          .filter((m) => m.role !== "Client")
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                      <select name="status" defaultValue={t.status}>
                        <option>Open</option>
                        <option>Pending</option>
                        <option>Resolved</option>
                      </select>
                      <input
                        name="tags"
                        placeholder="Tags"
                        defaultValue={t.tags || ""}
                      />
                      <textarea
                        name="notes"
                        placeholder="Internal notes"
                        defaultValue={t.notes || ""}
                      />
                      <button>Save and mark read</button>
                    </form>
                    <button onClick={() => run("/reply/" + t.id)}>
                      Generate reply in drafts
                    </button>
                  </article>
                );
              })}
            </section>
          )}
          {(!section || section === "Outreach") && (
            <section id="Outreach">
              <h2>Outreach · {studio.paused ? "paused" : "enabled"}</h2>
              <button
                disabled={studio.paused && !studio.live}
                onClick={() => {
                  if (
                    !studio.paused ||
                    confirm("Enable sending and resume queued messages?")
                  )
                    run("/pause/" + !studio.paused);
                }}
              >
                {studio.paused
                  ? studio.live
                    ? "Resume"
                    : "Mail unavailable"
                  : "Pause sending"}
              </button>
              <label>
                CSV · email,company
                <input
                  type="file"
                  accept=".csv"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) run("/import", { text: await f.text() });
                  }}
                />
              </label>
              <form onSubmit={form("/campaign")}>
                {studio.leads.map((l) => (
                  <label key={l.id}>
                    <input
                      type="checkbox"
                      name="recipients"
                      value={l.id}
                      disabled={!l.verified}
                    />
                    {l.contact_email} · {l.stage}
                  </label>
                ))}
                <input name="subject" required placeholder="Subject" />
                <textarea name="text" required placeholder="Message" />
                <button disabled={studio.paused || !studio.live}>
                  Queue campaign
                </button>
              </form>
            </section>
          )}
          {(!section || section === "Reports") && (
            <section id="Reports">
              <h2>Visibility reports</h2>
              <form onSubmit={form("/audit")}>
                <input
                  type="url"
                  name="text"
                  required
                  placeholder="Public HTTPS page"
                />
                <button>Audit page</button>
              </form>
              <form onSubmit={form("/snapshot")}>
                <input name="text" required placeholder="Competitor domain" />
                <button>Request ad snapshot</button>
              </form>
              {studio.tasks
                .filter((t) => ["audit", "snapshot"].includes(t.kind))
                .map((t) => (
                  <details key={t.id}>
                    <summary>
                      {t.kind} · {t.body.domain || t.body.score + " / 100"} ·{" "}
                      {new Date(t.created * 1000).toLocaleString()}
                    </summary>
                    <pre>{JSON.stringify(t.body, null, 2)}</pre>
                    <a
                      download={t.kind + ".json"}
                      href={
                        "data:application/json;charset=utf-8," +
                        encodeURIComponent(JSON.stringify(t.body))
                      }
                    >
                      Export JSON
                    </a>
                  </details>
                ))}
            </section>
          )}
          {(!section || section === "Devices") && (
            <section id="Devices">
              <h2>Windows assistant</h2>
              <button onClick={() => run("!/workspaces/" + w + "/agent/pair")}>
                Generate pairing code
              </button>
              {studio.devices.map((d) => (
                <article key={d.id}>
                  {d.id} · {d.state}
                  {d.state === "active" && (
                    <div className="resources">
                      {["screenshot", "time", "stop"].map((action) => (
                        <button
                          key={action}
                          onClick={() => {
                            if (
                              action === "stop" ||
                              confirm(
                                "Request Supervisor approval for " +
                                  action +
                                  " on " +
                                  d.id +
                                  "?",
                              )
                            )
                              run(
                                "/devices/" +
                                  d.id +
                                  "/" +
                                  action +
                                  (action === "stop" ? "" : "?review=true"),
                              );
                          }}
                        >
                          {action === "stop" ? "Stop and revoke" : action}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}
          {(!section || section === "History") && (
            <section id="History">
              <h2>Queue and activity</h2>
              {studio.tasks.map((t) => (
                <p key={t.id}>
                  {new Date(t.created * 1000).toLocaleString()} · {t.kind}{" "}
                  {t.body.action} {t.body.channel} · {t.state} {t.result}
                </p>
              ))}
              {audit.map((a, i) => (
                <p key={i}>
                  {a.created_at} · {a.action}
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </>
  );
}
