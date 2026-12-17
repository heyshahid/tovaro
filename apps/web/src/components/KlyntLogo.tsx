import React from "react";

export function KlyntLogo() {
  return (
    <span className="inline-flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Tovaro"
        className="h-10 w-auto object-contain"
      />
    </span>
  );
}
