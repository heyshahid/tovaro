import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  MessagesSquare,
  Database,
  Bot,
  GitBranch,
  Send,
  Play,
  ArrowRight,
  X,
  Plus,
  Trash2,
  Settings2,
} from "lucide-react";
import { api } from "@/lib/api";
import { Context, platforms, Rule } from "./types";
type Editing = { edit: (rule: Rule | null) => void };
export function Rules({ d, edit, run, busy }: Context & Editing) {
  return (
    <div className="rule-grid">
      {d.rules.map((r) => (
        <article key={r.id} className="box stack">
          <div className="spread">
            <span className="tile">
              {r.trigger === "new_dm" ? <MessagesSquare /> : <MessageSquare />}
            </span>
            <button
              role="switch"
              aria-checked={r.is_active}
              aria-label={"Enable " + r.name}
              disabled={busy}
              className="toggle"
              onClick={() =>
                run("/automations/" + r.id + "/toggle", {}, "PATCH")
              }
            />
          </div>
          <div>
            <h2>{r.name}</h2>
            <p>
              Draft a {r.config.tone.toLowerCase()} reply to new{" "}
              {r.trigger === "new_dm" ? "direct messages" : "comments"} on{" "}
              {r.config.channels.join(", ") || "all channels"}.
            </p>
          </div>
          <div className="spread">
            <small>{r.runs_count.toLocaleString()} runs</small>
            <button className="outline" onClick={() => edit(r)}>
              <Settings2 size={16} /> Open
            </button>
          </div>
        </article>
      ))}
      <button className="box add-rule" onClick={() => edit(null)}>
        <Plus /> New Automation
      </button>
    </div>
  );
}
export function Editor({
  d,
  root,
  rule,
  close,
  busy,
  run,
  error,
  go,
}: Context & { rule: Rule | null; close: () => void; error: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const config = rule?.config;
  const [custom, customize] = useState(Boolean(config?.model));
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="editor"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const get = (k: string) => String(fields.get(k) || "").trim();
          const data = {
            name: get("name"),
            trigger: get("trigger"),
            action: "ai_reply",
            is_active: rule?.is_active ?? true,
            config: {
              tone: get("tone"),
              instructions: get("instructions"),
              handoff: get("handoff"),
              model: custom ? get("model") : "",
              channels: fields.getAll("channels"),
              start: get("start"),
              end: get("end"),
            },
          };
          if (!data.name) return;
          if (
            await run(
              rule ? "/automations/" + rule.id : "/automations",
              { ...data, workspace_id: root.split("/").pop() },
              rule ? "PATCH" : "POST",
            )
          ) {
            close();
            go("automations");
          }
        }}
      >
        <div className="spread">
          <h2>{rule ? "Configure automation" : "New Automation"}</h2>
          <button
            type="button"
            aria-label="Close configuration"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <label>
          Agent name
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={rule?.name}
          />
        </label>
        <label>
          Trigger
          <select name="trigger" defaultValue={rule?.trigger}>
            <option value="new_dm">New direct message</option>
            <option value="new_comment">New comment</option>
          </select>
        </label>
        <label>
          Instructions
          <textarea
            name="instructions"
            maxLength={3000}
            defaultValue={config?.instructions}
          />
        </label>
        <label>
          Tone
          <select name="tone" defaultValue={config?.tone || "Professional"}>
            {["Professional", "Friendly", "Empathetic", "Concise"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          AI model
          <select
            value={custom ? "custom" : "default"}
            onChange={(e) => customize(e.target.value === "custom")}
          >
            <option value="default">
              Workspace · {d.model?.model || "Configure in Integrations"}
            </option>
            <option value="custom">
              Other model from {d.model?.provider || "workspace provider"}
            </option>
          </select>
        </label>
        {custom && (
          <label>
            Model ID
            <input name="model" required defaultValue={config?.model} />
          </label>
        )}
        <fieldset>
          <legend>Active channels</legend>
          <div className="line wrap">
            {platforms.map((p) => (
              <label className="check" key={p}>
                <input
                  type="checkbox"
                  name="channels"
                  value={p.toLowerCase()}
                  defaultChecked={
                    !config?.channels.length ||
                    config.channels.includes(p.toLowerCase())
                  }
                />
                {p}
              </label>
            ))}
          </div>
          <small>
            No selection uses all channels. The most recent matching rule runs.
          </small>
        </fieldset>
        <fieldset>
          <legend>Working hours · UTC</legend>
          <div className="line">
            <input
              type="time"
              aria-label="Start time"
              name="start"
              defaultValue={config?.start || "00:00"}
              required
            />
            –
            <input
              type="time"
              aria-label="End time"
              name="end"
              defaultValue={config?.end || "00:00"}
              required
            />
          </div>
          <small>Matching start and end times allow all hours.</small>
        </fieldset>
        <label>
          Hand-off rules
          <textarea
            name="handoff"
            maxLength={1000}
            defaultValue={config?.handoff}
            placeholder="When should the agent refer to a human?"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="spread">
          <button className="solid" disabled={busy}>
            Save automation
          </button>
          {rule && (
            <button
              className="outline"
              type="button"
              disabled={busy}
              onClick={async () => {
                if (
                  confirm("Delete this automation?") &&
                  (await run("/automations/" + rule.id, undefined, "DELETE"))
                )
                  close();
              }}
            >
              <Trash2 size={16} /> Delete
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
const nodes = [
  ["Trigger", MessagesSquare],
  ["Create record", Database],
  ["AI agent", Bot],
  ["Condition", GitBranch],
  ["Action", Send],
] as const;
export function Canvas({ d, root, edit, go }: Context & Editing) {
  const [id, pick] = useState("");
  const [index, inspect] = useState(0);
  const [text, input] = useState("");
  const [channel, filter] = useState("");
  const [output, result] = useState("");
  const [testing, start] = useState(false);
  const rule = d.rules.find((r) => r.id === id) || d.rules[0];
  if (!rule)
    return (
      <article className="box stack">
        <p>Start with an inbox automation to inspect and test its workflow.</p>
        <button className="solid" onClick={() => edit(null)}>
          Create automation
        </button>
      </article>
    );
  const options = rule.config.channels.length
    ? rule.config.channels
    : platforms.map((c) => c.toLowerCase());
  const current = options.includes(channel) ? channel : options[0];
  const details = [
    rule.trigger === "new_comment" ? "New comment" : "New direct message",
    "Save a workspace-scoped run record.",
    rule.config.model || d.model?.model || "Set a provider in Integrations",
    rule.config.handoff || "Route uncertain requests to a teammate.",
    "Save a reply draft for human review.",
  ];
  return (
    <>
      <div className="line wrap">
        <select
          aria-label="Workflow"
          value={rule.id}
          onChange={(e) => {
            pick(e.target.value);
            result("");
          }}
        >
          {d.rules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <button className="outline" onClick={() => edit(rule)}>
          Configure
        </button>
      </div>
      <div className="flow box">
        <div className="nodes">
          {nodes.map(([name, Icon], i) => (
            <div key={name} className="line">
              {i > 0 && <ArrowRight size={16} />}
              <button aria-pressed={index === i} onClick={() => inspect(i)}>
                <Icon size={20} />
                {name}
              </button>
            </div>
          ))}
        </div>
        <div className="branch">
          <GitBranch size={16} /> Hand-off → human review
        </div>
        <h2>{nodes[index][0]}</h2>
        <p>{details[index]}</p>
      </div>
      <form
        className="box stack"
        onSubmit={async (e) => {
          e.preventDefault();
          start(true);
          result("");
          try {
            const response = await api(root + "/run/" + rule.id, {
              channel: current,
              text,
            });
            result(response.outcome + "\n" + response.suggestion);
          } catch (e) {
            result(String(e));
          } finally {
            start(false);
          }
        }}
      >
        <h2>Test workflow</h2>
        <p>
          Runs the configured model using this input. No outbound message is
          sent.
        </p>
        <select
          aria-label="Test channel"
          value={current}
          onChange={(e) => filter(e.target.value)}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <textarea
          required
          aria-label="Test message"
          placeholder="Enter a message to process"
          value={text}
          onChange={(e) => input(e.target.value)}
        />
        <div className="line">
          <button
            className="solid"
            disabled={testing || d.policy.mode === "paused"}
          >
            <Play size={14} />
            {testing ? "Running…" : "Test Workflow"}
          </button>
          {!d.model && (
            <button type="button" onClick={() => go("integrations")}>
              Set up model
            </button>
          )}
        </div>
        <output>{output}</output>
      </form>
    </>
  );
}
