import React from "react";

export function KlyntLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tovaro-icon.png"
        alt="Tovaro"
        className="h-9 w-9 rounded-lg object-cover shrink-0"
      />
      <span className="text-lg font-bold tracking-tight text-[var(--text)]">
        Tovaro
      </span>
    </span>
  );
}
