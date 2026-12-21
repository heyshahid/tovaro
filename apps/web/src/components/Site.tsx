"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, ReactNode } from "react";
import { api, base } from "@/lib/api";
import { KlyntLogo } from "./KlyntLogo";
const repo = "https://github.com/heyshahid/tovaro";
const links = [
  "modules",
  "how-it-works",
  "open-source",
  "pricing",
  "docs",
  "download",
];
export function Theme() {
  const pathname = usePathname();
  const [dark, set] = useState(false);
  useEffect(() => {
    const d = localStorage.theme === "dark";
    document.documentElement.dataset.theme = d ? "dark" : "light";
    queueMicrotask(() => set(d));
  }, []);
  if (
    ["/", "/studio", "/signin", "/signup", "/docs", "/download"].includes(
      pathname,
    )
  )
    return null;
  return (
    <button
      className="theme"
      type="button"
      aria-label="Dark theme"
      aria-pressed={dark}
      onClick={() => {
        localStorage.theme = dark ? "light" : "dark";
        document.documentElement.dataset.theme = localStorage.theme;
        set(!dark);
      }}
    >
      {dark ? "☀" : "☾"}
    </button>
  );
}
export function Header() {
  const [signed, session] = useState(false);
  useEffect(() => {
    const check = () =>
      api("/auth/me")
        .then(() => session(true))
        .catch(() => session(false));
    void check();
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  const [open, set] = useState(false);
  return (
    <header className="mast">
      <Link href="/">
        <KlyntLogo />
      </Link>
      <button
        className="md:hidden"
        onClick={() => set(!open)}
        aria-expanded={open}
      >
        Menu
      </button>
      <nav className={open ? "expanded" : ""}>
        {links.map((l) => (
          <Link key={l} href={"/" + l}>
            {l.replaceAll("-", " ")}
          </Link>
        ))}
      </nav>
      {signed ? (
        <Link className="primary" href="/dashboard">
          Open Dashboard
        </Link>
      ) : (
        <>
          <Link href="/signin">Sign in</Link>
          <Link className="primary" href="/signup">
            Start free
          </Link>
        </>
      )}
    </header>
  );
}
export function Resources() {
  return (
    <div className="resources">
      <Link href="/docs">Documentation</Link>
      <Link href="/download">Windows setup</Link>
      <a href={repo}>GitHub ↗</a>
      <a href="/license.txt">MIT license</a>
      <a href="/environment-reference.txt">Environment reference</a>
      <a href="mailto:sam@zotirlabs.com">sam@zotirlabs.com</a>
    </div>
  );
}
export function Article({
  title,
  sections,
  children,
}: {
  title: string;
  sections: string[];
  children?: ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="paper">
        <Link href="/dashboard">Open dashboard →</Link>
        <h1>{title}</h1>
        {sections.map((s) => {
          const [heading, text] = s.split("|");
          return (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          );
        })}
        {children}
        {title.startsWith("Windows") && (
          <a className="primary" href="/Tovaro-Windows-source.zip" download>
            Download source ZIP
          </a>
        )}
        {title.startsWith("Plans") && (
          <Link className="primary" href="/account/billing">
            Choose plan
          </Link>
        )}
        <Resources />
        <div className="resources">
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/terms-of-service">Terms</Link>
          <Link href="/data-deletion">Data deletion</Link>
        </div>
      </main>
    </>
  );
}
export function Providers({ link = false }: { link?: boolean }) {
  const [list, set] = useState<string[]>([]);
  useEffect(() => {
    api("/auth/providers")
      .then(set)
      .catch(() => set([]));
  }, []);
  return (
    <div
      className={
        link
          ? "resources"
          : "flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] font-medium text-zinc-500 [&>a:hover]:text-black"
      }
    >
      {list.map((p) => (
        <a
          key={p}
          className={
            link
              ? undefined
              : "mb-1 flex w-full items-center justify-center rounded-xl border border-black/[0.08] bg-white py-3 text-[14px] font-semibold text-[#111110] shadow-xs hover:bg-zinc-50 motion-safe:transition-transform motion-safe:active:scale-[0.98]"
          }
          href={base + "/api/v1/auth/oauth/" + p + (link ? "?link=true" : "")}
        >
          {link ? "Link" : "Continue with"}{" "}
          {p === "github" ? "GitHub" : "Google"}
        </a>
      ))}
      <Link href="/privacy-policy">OAuth permissions</Link>
      <a href="mailto:sam@zotirlabs.com">Support</a>
    </div>
  );
}
export function Recovery({ mode }: { mode: string }) {
  const [message, set] = useState("");
  const forgot = mode === "forgot-password",
    del = mode === "data-deletion",
    verify = mode === "verify-email";
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const token = new URLSearchParams(location.hash.slice(1)).get("token");
        try {
          if (del && !token) {
            set((await api("/auth/delete/request", {})).status);
            return;
          }
          if (
            del &&
            !confirm(
              "Permanently delete your account and all owned workspaces?",
            )
          )
            return;
          const data = await api(
            "/auth/" +
              (forgot
                ? "reset-password/request"
                : del
                  ? "delete"
                  : verify
                    ? "verify-email/confirm"
                    : "reset-password/confirm"),
            {
              token,
              email: form.get("email"),
              new_password: form.get("password"),
            },
          );
          set(data.message || data.status);
          history.replaceState(null, "", location.pathname);
        } catch (err) {
          set(String(err));
        }
      }}
    >
      {forgot ? (
        <input required type="email" name="email" placeholder="Email address" />
      ) : !del && !verify ? (
        <input
          name="password"
          required
          type="password"
          minLength={10}
          placeholder="New password · 10 characters minimum"
        />
      ) : null}
      <button>
        {del
          ? "Request or confirm deletion"
          : forgot
            ? "Email reset link"
            : verify
              ? "Confirm email"
              : "Set password"}
      </button>
      <Link href="/signin">Log in</Link>
      <p role="status">{message}</p>
    </form>
  );
}
export function Preview() {
  const [step, set] = useState(0);
  const stages = [
    ["Source", "Add a transcript, brief or public page."],
    [
      "Draft",
      "Generate separate hooks for short video and copy for professional networks.",
    ],
    ["Review", "Edit the text and approve a publishing time."],
    [
      "Delivery",
      "A worker submits approved drafts to the configured provider.",
    ],
  ];
  return (
    <section className="preview" id="how-it-works">
      <strong>Interactive workflow preview</strong>
      <div className="resources">
        {stages.map(([s], i) => (
          <button key={s} aria-pressed={i === step} onClick={() => set(i)}>
            {i + 1} · {s}
          </button>
        ))}
      </div>
      <p key={step} aria-live="polite">
        {stages[step][1]}
      </p>
    </section>
  );
}
