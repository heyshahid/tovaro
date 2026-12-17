import React from "react";

export function KlyntLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Tovaro" height={32} className="h-8 w-auto" />
    </span>
  );
}
