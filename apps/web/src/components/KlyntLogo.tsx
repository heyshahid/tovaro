import React from "react";

export function KlyntLogo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M7 5V23"
          stroke="#4F46E5"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M20 6L12 14L20 22"
          stroke="#4F46E5"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23 9L18 14L23 19"
          stroke="#4F46E5"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-bold tracking-tight text-[#0F172A] text-base">
        Klynt
      </span>
    </span>
  );
}
