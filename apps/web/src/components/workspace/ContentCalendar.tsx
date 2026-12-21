import { dateKey, type ViewProps } from "@/types/workspace";
import { ChevronLeft, ChevronRight } from "lucide-react";
const nav =
  "flex items-center gap-1 rounded-lg border border-black/[0.06] bg-white px-3 py-2 text-[13px] font-medium shadow-xs hover:bg-zinc-50";
export default function ContentCalendar({
  items,
  onOpen,
  month,
  onMonth,
}: ViewProps & { month: Date; onMonth: (date: Date) => void }) {
  const y = month.getFullYear(),
    m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const size = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7) * 7;
  const today = dateKey(new Date());
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-[21px] font-bold tracking-tight">
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <div className="flex gap-2">
          <button
            className={nav}
            onClick={() => onMonth(new Date(y, m - 1, 1))}
          >
            <ChevronLeft size={15} />
            Prev
          </button>
          <button className={nav} onClick={() => onMonth(new Date())}>
            Today
          </button>
          <button
            className={nav}
            onClick={() => onMonth(new Date(y, m + 1, 1))}
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <div className="overflow-auto rounded-2xl border border-black/[0.06] shadow-xs">
        <div className="grid min-w-[740px] grid-cols-7 gap-px bg-zinc-200">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div
              key={day}
              className="bg-zinc-50 p-3 text-center font-semibold text-zinc-600"
            >
              {day}
            </div>
          ))}
          {Array.from({ length: size }, (_, i) => {
            const day = new Date(y, m, i - offset + 1),
              key = dateKey(day);
            return (
              <div
                key={key}
                className={
                  "min-h-36 min-w-0 p-2 " +
                  (day.getMonth() === m
                    ? "bg-white"
                    : "bg-zinc-50 text-zinc-400")
                }
              >
                <time
                  dateTime={key}
                  className={
                    "inline-flex size-8 items-center justify-center rounded-full font-medium " +
                    (today === key ? "bg-zinc-900 text-white" : "")
                  }
                >
                  {day.getDate()}
                </time>
                {items
                  .filter((item) => item.scheduledDate === key)
                  .sort((a, b) =>
                    a.scheduledTime.localeCompare(b.scheduledTime),
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      onClick={() => onOpen(item.id)}
                      className="mt-1 block w-full motion-safe:transition-transform motion-safe:hover:-translate-y-[2px] rounded-lg border border-zinc-100 bg-[#F7F7F5] p-2 text-left text-[12px] text-zinc-950 hover:bg-zinc-100"
                    >
                      <span className="block font-semibold text-zinc-700">
                        {item.scheduledTime || "All day"}
                      </span>
                      <span className="line-clamp-3 [overflow-wrap:anywhere]">
                        {item.title || "Untitled"}
                      </span>
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
