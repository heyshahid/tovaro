import { motion } from "framer-motion";
import { spring } from "./Motion";
import { useState } from "react";
import { CalendarDays, GripVertical, Plus } from "lucide-react";
import {
  channels,
  statuses,
  type ItemStatus,
  type ViewProps,
} from "@/types/workspace";
const dots: Record<ItemStatus, string> = {
  idea: "border border-zinc-400",
  draft: "bg-zinc-300",
  review: "bg-zinc-400",
  scheduled: "bg-zinc-600",
  published: "bg-[#111110]",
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
  const [dragged, setDragged] = useState("");
  const [over, setOver] = useState<ItemStatus | null>(null);
  return (
    <div
      className="grid grid-cols-[repeat(5,minmax(205px,1fr))] gap-4 overflow-x-auto pb-4"
      onDragEnd={() => {
        setDragged("");
        setOver(null);
      }}
    >
      {(Object.keys(statuses) as ItemStatus[]).map((status) => {
        const cards = items.filter((item) => item.status === status);
        return (
          <section
            key={status}
            aria-label={statuses[status]}
            onDragOver={(e) => {
              if (!dragged) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setOver(status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              if (dragged && e.dataTransfer.getData("text/plain") === dragged)
                onMove(dragged, status);
              setDragged("");
            }}
            className={
              "min-h-[390px] rounded-2xl border p-3 transition-colors " +
              (over === status
                ? "border-zinc-400 bg-[#EBEBE7] shadow-inner"
                : "border-black/[0.06] bg-[#F7F7F5]")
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
              <motion.div
                key={item.id}
                layoutId={"card-" + item.id}
                layout="position"
                transition={spring}
                whileHover={dragged ? undefined : { y: -2 }}
                animate={{ opacity: dragged === item.id ? 0.38 : 1 }}
              >
                <button
                  draggable
                  onDragStart={(e) => {
                    setDragged(item.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", item.id);
                  }}
                  onClick={() => onOpen(item.id)}
                  className="mb-3 block w-full rounded-xl border border-black/[0.06] bg-white p-4 text-left shadow-xs transition hover:border-zinc-300 hover:shadow-md active:cursor-grabbing"
                >
                  <span className="flex items-center justify-between">
                    <span
                      className={
                        "rounded-md px-2 py-1 text-[11px] font-semibold " +
                        "bg-[#F7F7F5] text-zinc-700 border border-black/[0.06]"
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
                      {item.scheduledTime && (
                        <span>· {item.scheduledTime}</span>
                      )}
                    </time>
                  )}
                </button>
              </motion.div>
            ))}
            {over === status && (
              <div className="mb-3 rounded-xl border border-dashed border-zinc-400 py-5 text-center text-[12px] text-zinc-600 pointer-events-none">
                Move to {statuses[status]}
              </div>
            )}
            <button
              onClick={() => onNew(status)}
              className="flex w-full items-center gap-2 rounded-lg p-2 font-medium text-zinc-500 hover:bg-zinc-200/60 hover:text-[#111110]"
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
