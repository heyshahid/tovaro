import { useState } from "react";
import { CalendarDays, GripVertical, Plus } from "lucide-react";
import {
  channels,
  statuses,
  type Channel,
  type ItemStatus,
  type ViewProps,
} from "@/types/workspace";
const colors: Record<Channel, string> = {
  youtube: "bg-red-50 text-red-700",
  linkedin: "bg-sky-50 text-sky-800",
  instagram: "bg-pink-50 text-pink-700",
  x: "bg-zinc-100 text-black",
  tiktok: "bg-teal-50 text-teal-800",
  facebook: "bg-blue-50 text-blue-800",
};
const dots: Record<ItemStatus, string> = {
  idea: "bg-zinc-400",
  draft: "bg-indigo-400",
  review: "bg-amber-400",
  scheduled: "bg-sky-400",
  published: "bg-emerald-500",
};
const format = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
export default function KanbanBoard({
  items,
  onOpen,
  onMove,
  onNew,
}: ViewProps & {
  onMove: (id: string, status: ItemStatus) => void;
  onNew: (status: ItemStatus) => void;
}) {
  const [over, setOver] = useState<ItemStatus | null>(null);
  return (
    <div
      className="grid grid-cols-[repeat(5,minmax(205px,1fr))] gap-4 overflow-x-auto pb-4"
      onDragEnd={() => setOver(null)}
    >
      {(Object.keys(statuses) as ItemStatus[]).map((status) => {
        const cards = items.filter((item) => item.status === status);
        return (
          <section
            key={status}
            aria-label={statuses[status]}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              onMove(e.dataTransfer.getData("text/plain"), status);
            }}
            className={
              "min-h-[390px] rounded-2xl border p-3 transition-colors " +
              (over === status
                ? "border-indigo-300 bg-indigo-50"
                : "border-zinc-200/70 bg-zinc-100/70")
            }
          >
            <h2 className="mb-4 flex items-center gap-2 px-1 pt-2 text-[14px] font-semibold">
              <span className={"size-2.5 rounded-full " + dots[status]} />
              {statuses[status]}
              <span className="rounded-md bg-zinc-200/70 px-2 text-[12px] text-zinc-600">
                {cards.length}
              </span>
            </h2>
            {cards.map((item) => (
              <button
                key={item.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                }}
                onClick={() => onOpen(item.id)}
                className="mb-3 block w-full rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-xs transition hover:border-zinc-300 hover:shadow-md active:cursor-grabbing"
              >
                <span className="flex items-center justify-between">
                  <span
                    className={
                      "rounded-md px-2 py-1 text-[11px] font-semibold " +
                      colors[item.channel]
                    }
                  >
                    {channels[item.channel]}
                  </span>
                  <GripVertical
                    size={15}
                    className="cursor-grab text-zinc-400"
                  />
                </span>
                <span className="mt-3 block text-[15px] font-semibold tracking-tight [overflow-wrap:anywhere]">
                  {item.title || "Untitled"}
                </span>
                {item.scheduledDate && (
                  <time
                    dateTime={item.scheduledDate}
                    className="mt-5 flex items-center gap-2 text-[12px] text-zinc-500"
                  >
                    <CalendarDays size={14} />
                    {format.format(
                      new Date(item.scheduledDate + "T12:00"),
                    )}{" "}
                    {item.scheduledTime && <span>· {item.scheduledTime}</span>}
                  </time>
                )}
              </button>
            ))}
            <button
              onClick={() => onNew(status)}
              className="flex w-full items-center gap-2 rounded-lg p-2 font-medium text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
            >
              <Plus size={15} />
              Add page
            </button>
          </section>
        );
      })}
    </div>
  );
}
