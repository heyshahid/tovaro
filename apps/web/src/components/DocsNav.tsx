"use client";
import { useEffect, useState } from "react";
import { Indicator } from "./workspace/Motion";
export default function DocsNav({ sections }: { sections: string[][] }) {
  const [current, setCurrent] = useState(sections[0][0]);
  useEffect(() => {
    const anchors = sections.map(([id]) => document.getElementById(id));
    const track = () => {
      const bottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 3;
      const reached = anchors.filter(
        (section) => section && section.getBoundingClientRect().top <= 174,
      );
      setCurrent(
        (bottom ? anchors.at(-1) : reached.at(-1))?.id ?? sections[0][0],
      );
    };
    track();
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    return () => {
      window.removeEventListener("scroll", track);
      window.removeEventListener("resize", track);
    };
  }, [sections]);
  return (
    <nav aria-label="On this page" className="flex flex-wrap gap-1 lg:flex-col">
      {sections.map(([id, title], i) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={current === id ? "location" : undefined}
          className={
            "relative isolate flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium hover:text-black " +
            (current === id ? "text-[#111110]" : "text-zinc-600")
          }
        >
          {current === id && <Indicator id="doc-section" />}
          <span className="font-mono text-[11px] text-zinc-500">0{i + 1}</span>
          {title}
        </a>
      ))}
    </nav>
  );
}
