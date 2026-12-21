import { useState } from "react";
import {
  ArrowUpRight,
  Send,
  Inbox,
  UsersRound,
  ShieldCheck,
  Activity,
  Bot,
  Monitor,
  Globe,
  MessagesSquare,
  Mail,
  Clock,
  Check,
  X,
  Workflow,
  CalendarDays,
} from "lucide-react";
import { admin, Context, Data, display, pending, Policy, Task } from "./types";

const agents = [
  { title: "Repurpose Agent", kinds: ["publish"], icon: Send },
  {
    title: "Inbox Reply Agent",
    kinds: ["suggest", "reply"],
    icon: MessagesSquare,
  },
  { title: "Outreach Agent", kinds: ["mail", "batch", "verify"], icon: Mail },
  { title: "SEO Audit Agent", kinds: ["audit", "snapshot"], icon: Globe },
  { title: "Desktop Assistant", kinds: ["device"], icon: Monitor },
];
function label(t: Task) {
  return [
    t.body.channel,
    t.body.action,
    t.body.subject,
    t.body.source,
    t.body.text,
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 85);
}
export function Feed({ d, short = false }: { d: Data; short?: boolean }) {
  const rows = [
    ...d.tasks.map((t) => ({
      key: t.id,
      time: t.created * 1000,
      title: display(t.kind) + " · " + display(t.state),
      detail: label(t) || t.result || "",
    })),
    ...d.history.map((a) => ({
      key: a.id,
      time: Date.parse(a.created_at),
      title: display(a.action),
      detail: /^[0-9a-f-]{36}$/i.test(a.resource) ? "" : a.resource,
    })),
  ].sort((a, b) => b.time - a.time);
  return (
    <article className="box">
      <h2>
        <Activity />
        Supervisor Activity Feed
      </h2>
      {!rows.length && (
        <p className="empty">
          Activity appears here when your workspace starts processing tasks.
        </p>
      )}
      {rows.slice(0, short ? 6 : undefined).map((r) => (
        <div className="feed line" key={r.key}>
          <span className="tile">
            <Bot />
          </span>
          <div>
            <strong>{r.title}</strong>
            <small>{r.detail}</small>
          </div>
          <time>
            {new Date(r.time).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </div>
      ))}
    </article>
  );
}
export function Charts({ d }: { d: Data }) {
  const posts = d.tasks.filter(
    (t) => t.kind === "publish" && t.state === "sent",
  );
  const channels = Array.from(
    new Set([
      "YouTube Shorts",
      "Instagram Reels",
      "TikTok",
      "LinkedIn",
      "Facebook",
      "X",
      ...posts.map((t) => t.body.channel || "Other"),
    ]),
  );
  const totals = channels.map(
    (c) => posts.filter((t) => (t.body.channel || "Other") === c).length,
  );
  const enabled = d.rules.filter((r) => r.is_active).length;
  return (
    <div className="split">
      <article className="box">
        <div className="spread">
          <h2>Channel output</h2>
          <small>Published · all time</small>
        </div>
        <div className="bars" aria-label="Published posts by channel">
          {channels.map((name, i) => (
            <div className="bar" key={name}>
              <div
                style={{
                  height: (100 * totals[i]) / Math.max(1, ...totals) + "%",
                }}
              >
                <strong>{totals[i]}</strong>
              </div>
              <small>{name.replace(" Shorts", "").replace(" Reels", "")}</small>
            </div>
          ))}
        </div>
      </article>
      <article className="box">
        <h2>Workflow breakdown</h2>
        <div className="breakdown">
          <div
            className="workflow-donut"
            style={{
              background:
                "conic-gradient(var(--cc-blue) " +
                (d.rules.length ? (enabled / d.rules.length) * 100 : 0) +
                "%, var(--border) 0)",
            }}
          >
            <div>
              <strong>{d.rules.length}</strong>
              <small>Automations</small>
            </div>
          </div>
          <div>
            <p>
              <i className="dot" />
              Active <strong>{enabled}</strong>
            </p>
            <p>
              <i className="dot dim" />
              Paused <strong>{d.rules.length - enabled}</strong>
            </p>
            <p>
              Runs{" "}
              <strong>{d.rules.reduce((n, r) => n + r.runs_count, 0)}</strong>
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
export function Overview({ d, name, go }: Context & { name: string }) {
  const now = new Date();
  const cards = [
    {
      icon: Send,
      title: "Published posts",
      n: d.tasks.filter((t) => t.kind === "publish" && t.state === "sent")
        .length,
      page: "social",
    },
    {
      icon: Inbox,
      title: "Unread messages",
      n: d.messages.filter((m) => !m.is_read).length,
      page: "inbox",
    },
    {
      icon: UsersRound,
      title: "Total leads",
      n: d.leads.length,
      page: "sales",
    },
    {
      icon: ShieldCheck,
      title: "Needs your OK",
      n: pending(d).length,
      page: "supervisor",
    },
  ];
  return (
    <>
      <div className="spread greeting">
        <div>
          <small>AI Command Center</small>
          <h1>
            Good{" "}
            {now.getHours() < 12
              ? "morning"
              : now.getHours() < 18
                ? "afternoon"
                : "evening"}
            , {name.trim().split(" ")[0]}
          </h1>
        </div>
        <span className="line">
          <CalendarDays size={16} />
          {now.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      </div>
      <div className="metrics">
        {cards.map(({ icon: Icon, title, n, page }) => (
          <button key={page} className="box" onClick={() => go(page)}>
            <span className="tile">
              <Icon />
            </span>
            <ArrowUpRight size={15} />
            <strong>{n.toLocaleString()}</strong>
            {title}
          </button>
        ))}
      </div>
      <Charts d={d} />
      <div className="split">
        <Feed d={d} short />
        <Agents d={d} />
      </div>
    </>
  );
}
function Agents({ d }: { d: Data }) {
  return (
    <article className="box">
      <h2>
        <Bot />
        Workspace agents
      </h2>
      {agents.map(({ title, kinds, icon: Icon }) => {
        const tasks = d.tasks.filter((t) => kinds.includes(t.kind));
        const attention = tasks.some((t) =>
          ["draft", "review", "failed", "blocked", "confirming"].includes(
            t.state,
          ),
        );
        const working = tasks.some((t) =>
          ["running", "executing"].includes(t.state),
        );
        const status = attention ? "Needs you" : working ? "Working" : "Idle";
        return (
          <div className="agent line" key={title}>
            <Icon size={17} />
            {title}
            <span
              className={
                "chip " + (attention ? "amber" : working ? "green" : "")
              }
            >
              {status}
            </span>
          </div>
        );
      })}
    </article>
  );
}
export function Approval({ ctx, task: t }: { ctx: Context; task: Task }) {
  const { d, run, root, busy } = ctx;
  const [text, set] = useState(t.body.text || "");
  const content = ["publish", "reply"].includes(t.kind);
  const [due, schedule] = useState("");
  const disabled =
    busy ||
    d.policy.mode === "paused" ||
    (content ? !d.delivery || !text.trim() : !admin(d)) ||
    (t.kind === "batch" && (!d.live || d.paused));
  return (
    <article className="review">
      <div className="spread">
        <strong>
          {t.kind === "batch"
            ? "Outreach batch"
            : t.kind === "device"
              ? "Desktop command"
              : t.kind === "reply"
                ? "Reply draft"
                : "Post draft"}{" "}
          · {t.body.channel || t.body.action || t.body.subject}
        </strong>
        <small>{new Date(t.created * 1000).toLocaleString()}</small>
      </div>
      {content ? (
        <textarea
          aria-label="Edit draft"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <p>{t.body.text || t.body.device}</p>
      )}
      {t.body.recipients && (
        <details>
          <summary>{t.body.recipients.length} recipients</summary>
          {t.body.recipients.join(", ")}
        </details>
      )}
      {t.kind === "publish" && (
        <label>
          Schedule (local time, blank for now)
          <input
            aria-label="Schedule post"
            type="datetime-local"
            value={due}
            onChange={(e) => schedule(e.target.value)}
          />
        </label>
      )}
      {content && !d.delivery && (
        <small>Delivery adapter unavailable. You can still save edits.</small>
      )}
      {t.kind === "batch" && (d.paused || !d.live) && (
        <small>Enable outreach before approval.</small>
      )}
      <div className="line wrap">
        <button
          disabled={disabled}
          className="solid"
          onClick={() =>
            content
              ? run(root + "/approve/" + t.id, {
                  text,
                  due: due ? Math.floor(Date.parse(due) / 1000) : 0,
                })
              : run(root + "/review/" + t.id + "/approve", {})
          }
        >
          <Check size={15} />
          {t.kind === "reply"
            ? "Approve & Send"
            : due
              ? "Approve & schedule"
              : "Approve"}
        </button>
        <button
          className="outline"
          disabled={busy || (!content && !admin(d))}
          onClick={() => run(root + "/review/" + t.id + "/decline", {})}
        >
          <X size={15} />
          Decline
        </button>
        {content && (
          <button
            className="outline"
            disabled={busy || !text.trim()}
            onClick={() => run(root + "/draft/" + t.id, { text }, "PATCH")}
          >
            Save edits
          </button>
        )}
      </div>
    </article>
  );
}
function Safety({ ctx }: { ctx: Context }) {
  const { d, root, run, busy } = ctx;
  const [p, set] = useState<Policy>(d.policy);
  return (
    <article className="box">
      <h2>
        <ShieldCheck />
        Safety rules
      </h2>
      <fieldset disabled={!admin(d) || busy} className="stack">
        <label>
          Email cap per day
          <input
            type="number"
            min="20"
            max="30"
            value={p.limit}
            onChange={(e) => set({ ...p, limit: Number(e.target.value) })}
          />
        </label>
        <small>Mailbox ceiling · {d.cap} emails per UTC day</small>
        <label>
          <input
            type="checkbox"
            checked={p.quiet}
            onChange={(e) => set({ ...p, quiet: e.target.checked })}
          />{" "}
          Quiet hours (UTC)
        </label>
        <div className="line">
          <input
            type="time"
            aria-label="Quiet from"
            value={p.quiet_start}
            onChange={(e) => set({ ...p, quiet_start: e.target.value })}
          />
          –
          <input
            type="time"
            aria-label="Quiet until"
            value={p.quiet_end}
            onChange={(e) => set({ ...p, quiet_end: e.target.value })}
          />
        </div>
        <label>
          <input
            type="checkbox"
            checked={p.bounce}
            onChange={(e) => set({ ...p, bounce: e.target.checked })}
          />{" "}
          Pause outreach on bounce
        </label>
        <button className="outline" onClick={() => run(root + "/safety", p)}>
          Save rules
        </button>
      </fieldset>
      <p>Outreach · {d.paused ? "Paused" : "Enabled"}</p>
      <button
        disabled={
          !admin(d) || busy || (d.paused && (!d.live || p.mode === "paused"))
        }
        className="outline"
        onClick={() => {
          if (!d.paused || confirm("Resume queued emails?"))
            run(root + "/pause/" + !d.paused, {});
        }}
      >
        {d.paused ? "Resume outreach" : "Pause outreach"}
      </button>
    </article>
  );
}
export function Supervisor(ctx: Context) {
  const { d, root, run, busy } = ctx;
  const list = pending(d);
  return (
    <>
      <div className="box">
        <div className="spread">
          <h2>
            <Workflow />
            Safety mode
          </h2>
          <div className="modes">
            {(["auto", "ask", "paused"] as const).map((m, i) => (
              <button
                key={m}
                disabled={!admin(d) || busy}
                aria-pressed={d.policy.mode === m}
                onClick={() => {
                  if (
                    m !== "auto" ||
                    confirm(
                      "Allow submitted campaigns to queue without a second review?",
                    )
                  )
                    run(root + "/safety", { ...d.policy, mode: m });
                }}
              >
                {["Autopilot", "Ask before sending", "Pause all"][i]}
              </button>
            ))}
          </div>
        </div>
        <p>
          {d.policy.mode === "paused"
            ? "Queue and device actions paused. In-flight deliveries cannot be recalled."
            : d.policy.mode === "auto"
              ? "Submitted campaigns queue directly. Posts, replies and device commands still require approval."
              : "Campaigns, posts, replies and desktop requests wait for review."}
        </p>
      </div>
      <div className="split">
        <article className="box">
          <h2>
            <Clock />
            Needs your OK · {list.length}
          </h2>
          {!list.length && (
            <p className="empty">No requests awaiting approval.</p>
          )}
          {list.map((t) => (
            <Approval key={t.id} ctx={ctx} task={t} />
          ))}
        </article>
        <div className="stack">
          <Agents d={d} />
          <Safety key={JSON.stringify(d.policy)} ctx={ctx} />
        </div>
      </div>
    </>
  );
}
