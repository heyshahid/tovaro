import { Lightbulb, Plus, Trash2 } from "lucide-react";
import {
  channels,
  statuses,
  blockTypes,
  type PageBlock,
  type ContentItem,
} from "@/types/workspace";

const field =
  "mt-2 block w-full min-w-0 rounded-lg border border-black/[0.06] bg-white px-3 py-2.5 text-[14px] text-[#111110] shadow-xs";
export default function NotionEditor({
  item,
  onChange,
}: {
  item: ContentItem;
  onChange: (value: ContentItem) => void;
}) {
  function update(patch: Partial<ContentItem>) {
    onChange({ ...item, ...patch });
  }
  function edit(id: string, patch: Partial<PageBlock>) {
    update({
      blocks: item.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  }
  return (
    <article className="mx-auto max-w-[920px] rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="grid gap-4 border-b border-black/[0.06] p-5 text-[12px] font-medium text-zinc-600 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          Channel
          <select
            className={field}
            value={item.channel}
            onChange={(e) =>
              update({ channel: e.target.value as ContentItem["channel"] })
            }
          >
            {Object.entries(channels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            className={field}
            value={item.status}
            onChange={(e) =>
              update({ status: e.target.value as ContentItem["status"] })
            }
          >
            {Object.entries(statuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scheduled date
          <input
            className={field}
            type="date"
            value={item.scheduledDate}
            onChange={(e) => update({ scheduledDate: e.target.value })}
          />
        </label>
        <label>
          Scheduled time
          <input
            className={field}
            type="time"
            value={item.scheduledTime}
            onChange={(e) => update({ scheduledTime: e.target.value })}
          />
        </label>
      </div>
      <div className="p-5 sm:p-12">
        <textarea
          rows={1}
          aria-label="Page title"
          placeholder="Untitled"
          className="mb-6 w-full resize-none text-[30px] font-bold leading-tight tracking-tight [field-sizing:content] sm:text-[38px]"
          value={item.title}
          onChange={(e) => update({ title: e.target.value })}
        />
        {item.blocks.map(({ id, type, text, checked }, i) => (
          <div
            key={id}
            className={
              "group my-2 flex items-start gap-3 rounded-xl py-2 " +
              (type === "callout"
                ? "border border-zinc-100 bg-[#F7F7F5] p-4 text-zinc-950"
                : "")
            }
          >
            {type === "callout" && (
              <Lightbulb className="mt-1 shrink-0 text-zinc-600" size={19} />
            )}
            {type === "checklist" && (
              <input
                type="checkbox"
                className="mt-1.5 size-5 shrink-0 accent-[#111110]"
                aria-label={"Complete " + (text || "task")}
                checked={!!checked}
                onChange={(e) => edit(id, { checked: e.target.checked })}
              />
            )}
            <textarea
              rows={1}
              aria-label={type + " block " + (i + 1)}
              className={
                "min-w-0 flex-1 resize-y bg-transparent leading-relaxed [field-sizing:content] " +
                (type === "h1"
                  ? "text-[27px] font-bold tracking-tight"
                  : type === "h2"
                    ? "text-[21px] font-semibold"
                    : checked
                      ? "text-[16px] text-zinc-400 line-through"
                      : "text-[16px]")
              }
              placeholder={
                type === "text" ? "Start writing…" : type.toUpperCase()
              }
              value={text}
              onChange={(e) => edit(id, { text: e.target.value })}
            />
            <button
              aria-label={"Delete block " + (i + 1)}
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-600 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
              onClick={() =>
                update({ blocks: item.blocks.filter((b) => b.id !== id) })
              }
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        <div className="mt-8 flex flex-wrap gap-2 border-t border-zinc-100 pt-5">
          {blockTypes.map((type) => (
            <button
              key={type}
              className="flex items-center gap-1 rounded-lg border border-black/[0.06] px-3 py-2 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50"
              onClick={() =>
                update({
                  blocks: [
                    ...item.blocks,
                    { id: crypto.randomUUID(), type, text: "" },
                  ],
                })
              }
            >
              <Plus size={14} />
              {type.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
