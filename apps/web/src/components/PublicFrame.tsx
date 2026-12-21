"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X, Copy, Check } from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import { entrance } from "@/components/workspace/Motion";
import { api } from "@/lib/api";
export const wrap = "mx-auto w-full max-w-[1160px] px-5 sm:px-10";
export const surface =
  "rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_4px_#18181b05,0_8px_24px_#18181b03]";
export const button =
  "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-[15px] font-semibold tracking-tight motion-safe:transition-transform motion-safe:active:scale-[0.98]";
export const dark = "bg-[#111110] text-white shadow-md hover:bg-zinc-800";
const nav = [
  ["Modules", "/#modules"],
  ["Solutions", "/#solutions"],
  ["Pricing", "/#pricing"],
  ["Docs", "/docs"],
  ["Download", "/download"],
];

export function Brand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 text-[21px] font-bold tracking-[-.05em]"
    >
      <svg aria-hidden viewBox="0 0 32 32" className="size-9">
        <rect width="32" height="32" rx="9" fill="#111110" />
        <path d="M6 9h20l-3 5H9zm7 7h6v7l-6 3z" fill="white" />
      </svg>
      Tovaro
    </Link>
  );
}
export function Header() {
  const [open, setOpen] = useState(false);
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    const check = () =>
      api("/auth/me")
        .then(() => setSigned(true))
        .catch(() => setSigned(false));
    void check();
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  const links = nav.map(([name, path]) => (
    <Link
      key={name}
      href={path}
      onClick={() => setOpen(false)}
      className="py-2 text-zinc-600 hover:text-black"
    >
      {name}
    </Link>
  ));
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-md">
      <div
        className={
          wrap +
          " flex h-[72px] items-center justify-between text-[14px] font-semibold"
        }
      >
        <Brand />
        <nav className="hidden gap-8 lg:flex">{links}</nav>
        <div className="flex items-center gap-3 sm:gap-6">
          {!signed && (
            <Link href="/signin" className="hidden sm:block">
              Sign in
            </Link>
          )}
          <Link
            className={
              dark +
              " motion-safe:transition-transform motion-safe:active:scale-[0.98] rounded-xl px-4 py-3 text-[13px]"
            }
            href={signed ? "/dashboard" : "/register"}
          >
            {signed ? "Open Dashboard" : "Start free"}
          </Link>
          <button
            className="lg:hidden"
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="grid gap-2 border-t border-black/[0.06] bg-white p-6 text-lg lg:hidden">
          {links}
          {!signed && <Link href="/signin">Sign in</Link>}
        </nav>
      )}
    </header>
  );
}

export const canvas =
  "min-h-screen bg-[#FAFAFA] text-[#111110] tabular-nums [color-scheme:light] [--accent:#111110]";
export function PublicFrame({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className={canvas + " text-[15px]"}>
        <Header />
        {children}
        <footer className="border-t border-black/[0.06] bg-white">
          <div
            className={
              wrap + " flex flex-wrap items-center justify-between gap-6 py-10"
            }
          >
            <Brand />
            <nav
              aria-label="Resources"
              className="flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-medium text-zinc-600 [&_a:hover]:text-black"
            >
              <Link href="/docs">Docs</Link>
              <Link href="/download">Download</Link>
              <a href="https://github.com/heyshahid/tovaro">GitHub ↗</a>
              <a href="/license.txt">MIT license</a>
              <Link href="/privacy-policy">Privacy</Link>
              <Link href="/terms-of-service">Terms</Link>
              <Link href="/data-deletion">Data deletion</Link>
              <a href="mailto:sam@zotirlabs.com">Support</a>
            </nav>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
export function Intro({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div {...entrance(0)} className={className}>
      {children}
    </motion.div>
  );
}
export function Snippet({ label, code }: { label: string; code: string }) {
  const [result, setResult] = useState("Copy");
  useEffect(() => {
    if (result === "Copy") return;
    const timer = setTimeout(() => setResult("Copy"), 2000);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <div className="my-5 overflow-hidden rounded-xl border border-black/[0.06] bg-[#F7F7F5]">
      <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] px-4 py-2 text-[12px] font-semibold text-zinc-600">
        <span>{label}</span>
        <button
          type="button"
          aria-live="polite"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setResult("Copied");
            } catch {
              setResult("Select manually");
            }
          }}
          className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-black/5 motion-safe:transition-transform motion-safe:active:scale-[0.98]"
        >
          {result === "Copied" ? <Check size={14} /> : <Copy size={14} />}
          {result}
        </button>
      </div>
      <pre
        tabIndex={0}
        aria-label={label}
        className="overflow-x-auto p-5 font-mono text-[13px] leading-7 text-zinc-800"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
