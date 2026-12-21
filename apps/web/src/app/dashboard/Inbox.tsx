import { useState } from "react";
import { Sparkles, MessagesSquare } from "lucide-react";
import { Context, platforms } from "./types";
import { Approval } from "./Overview";
export function Inbox({ initial, ...ctx }: Context & { initial: string }) {
  const { d, root, run, busy } = ctx;
  const [filter, channel] = useState("All");
  const [picked, pick] = useState(initial);
  const [state, set] = useState("All");
  const byThread = new Map(d.threads.map((t) => [t.id, t]));
  const ids = Array.from(new Set(d.messages.map((m) => m.thread_id)));
  const threads = ids
    .map((id) => ({
      t: byThread.get(id),
      messages: d.messages.filter((m) => m.thread_id === id),
    }))
    .filter(
      ({ t, messages }) =>
        t &&
        (filter === "All" ||
          messages[0].platform.toLowerCase() === filter.toLowerCase()) &&
        (state === "All" ||
          t.status === state ||
          (state === "Unread" && messages.some((m) => !m.is_read))),
    );
  const current = threads.find(({ t }) => t?.id === picked) ?? threads[0];
  const t = current?.t;
  const replies = d.tasks.filter(
    (a) => a.kind === "reply" && a.body.thread === t?.id,
  );
  return (
    <div className="mailbox box">
      <aside>
        <div className="line wrap">
          {["All", ...platforms].map((p) => (
            <button
              className="chip"
              aria-pressed={p === filter}
              key={p}
              onClick={() => channel(p)}
            >
              {p}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter conversations"
          value={state}
          onChange={(e) => set(e.target.value)}
        >
          {["All", "Unread", "Open", "Pending", "Resolved"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {threads.map(({ t: item, messages }) => {
          if (!item) return null;
          const unread = messages.filter((m) => !m.is_read).length;
          return (
            <button
              className="thread"
              key={item.id}
              aria-pressed={item.id === t?.id}
              onClick={() => pick(item.id)}
            >
              <strong>{messages[0].sender}</strong>
              {unread > 0 && <b>{unread}</b>}
              <small>
                {messages[0].platform} · {item.status}
              </small>
              <p>{messages[0].content}</p>
            </button>
          );
        })}
        {!threads.length && <p>No matching conversations.</p>}
      </aside>
      {t ? (
        <section key={t.id}>
          <h2>{current.messages[0].sender}</h2>
          <form
            className="line wrap"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                root + "/thread/" + t.id,
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <select
              name="assigned"
              aria-label="Assigned teammate"
              defaultValue={t.assigned || ""}
            >
              <option value="">Unassigned</option>
              {d.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select name="status" aria-label="Status" defaultValue={t.status}>
              {["Open", "Pending", "Resolved"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <input name="tags" placeholder="Tags" defaultValue={t.tags || ""} />
            <input
              name="notes"
              placeholder="Internal notes"
              defaultValue={t.notes || ""}
            />
            <button className="outline" disabled={busy}>
              Save & mark read
            </button>
          </form>
          <div className="transcript">
            {[
              ...current.messages.map((m) => ({
                id: m.id,
                sender: m.sender,
                text: m.content,
                time: Date.parse(m.received_at),
                sent: false,
              })),
              ...replies
                .filter((a) => a.state === "sent")
                .map((a) => ({
                  id: a.id,
                  sender: "Team",
                  text: a.body.text,
                  time: a.due * 1000,
                  sent: true,
                })),
            ]
              .sort((a, b) => a.time - b.time)
              .map((m) => (
                <article key={m.id} className={m.sent ? "sent" : ""}>
                  <small>
                    {m.sender} · {new Date(m.time).toLocaleString()}
                  </small>
                  {m.text}
                </article>
              ))}
          </div>
          <button
            disabled={busy || d.policy.mode === "paused"}
            className="outline"
            onClick={() => run(root + "/reply/" + t.id, {})}
          >
            <Sparkles size={15} /> Draft AI reply
          </button>
          {replies.map((a) =>
            a.state === "draft" ? (
              <Approval key={a.id} ctx={ctx} task={a} />
            ) : (
              a.state !== "sent" && (
                <p key={a.id}>
                  {a.state} · {a.body.text}
                </p>
              )
            ),
          )}
        </section>
      ) : (
        <section className="empty">
          <MessagesSquare />
          Incoming messages and comments will appear here.
        </section>
      )}
    </div>
  );
}
