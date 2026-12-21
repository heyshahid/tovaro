import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowRight,
  FolderOpen,
  Terminal,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { PublicFrame, Intro, Snippet } from "@/components/PublicFrame";
import { RevealCard } from "@/components/workspace/Motion";
export const metadata = {
  title: "Windows Desktop Assistant",
  alternates: { canonical: "/download" },
};

function DesktopArt() {
  return (
    <div
      aria-hidden
      className="relative isolate grid min-h-[232px] place-items-center overflow-hidden rounded-2xl border border-black/[0.06] bg-[#F7F7F5] p-6 sm:p-12"
    >
      <svg
        viewBox="0 0 420 320"
        className="absolute inset-0 -z-10 size-full"
        fill="none"
        stroke="#111110"
        strokeOpacity=".13"
        preserveAspectRatio="xMidYMid slice"
      >
        {Array.from({ length: 25 }, (_, i) => (
          <rect
            key={i}
            width={178 + i * 12}
            height={118 + i * 10}
            x={121 - i * 6}
            y={101 - i * 5}
            rx="21"
            transform={"rotate(" + (i * 2.5 - 6) + " 210 160)"}
          />
        ))}
      </svg>
      <div className="w-full max-w-[285px] rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_18px_40px_-14px_#11111030]">
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4 text-[12px] font-semibold">
          <span className="flex items-center gap-2">
            <Terminal size={16} />
            Tovaro Assistant
          </span>
          <span className="text-zinc-500">Local</span>
        </div>
        <div className="my-5 flex h-12 items-center justify-center gap-[3px]">
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-[#111110]"
              style={{
                height: Math.round(
                  4 + 32 * Math.abs(Math.sin(i * 0.52) * Math.sin(i * 0.19)),
                ),
              }}
            />
          ))}
        </div>
        <p className="text-center text-[12px] font-medium text-zinc-500">
          “Take a screenshot”
        </p>
        <div className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-[#111110] p-3 text-[13px] font-semibold text-white">
          <ShieldCheck size={15} />
          Review command
        </div>
      </div>
    </div>
  );
}
const steps = [
  {
    icon: FolderOpen,
    title: "Extract the source",
    body: (
      <>
        Unzip the archive on Windows. Install Python 3.13 with Tcl/Tk, then open
        PowerShell in the folder containing <code>agent.py</code>. Review the
        scripts before running them.
      </>
    ),
  },
  {
    icon: Terminal,
    title: "Build and launch",
    body: (
      <>
        Build a local executable and launch it from the <code>dist</code>{" "}
        folder. To add a Start menu shortcut, run <code>.\\install.ps1</code>{" "}
        after the build.
      </>
    ),
    code: ".\\build.ps1\n.\\dist\\Tovaro.exe",
  },
  {
    icon: KeyRound,
    title: "Pair your computer",
    body: (
      <>
        In{" "}
        <Link
          href="/studio#Content"
          className="font-semibold text-[#111110] underline underline-offset-4"
        >
          Studio publishing tools
        </Link>
        , generate a single-use pairing code. Choose{" "}
        <strong>Pair computer</strong> in the agent, enter your HTTPS site
        address, then enter the code within five minutes. Pair again after
        restarting the agent.
      </>
    ),
  },
];
export default function Page() {
  return (
    <PublicFrame>
      <main className="mx-auto max-w-[1160px] px-5 py-12 sm:px-10 lg:py-20">
        <Intro className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
          <div>
            <p className="mb-6 flex items-center gap-2 text-[13px] font-semibold text-zinc-600">
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-4 fill-current"
              >
                <path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z" />
              </svg>
              Windows · Python 3.13
            </p>
            <h1 className="text-balance text-[clamp(40px,5.2vw,64px)] font-bold leading-[1.08] tracking-[-0.06em]">
              Windows Desktop Assistant
            </h1>
            <p className="mt-6 max-w-[480px] text-[17px] leading-relaxed text-zinc-600">
              Review voice commands, inspect the active window, and capture
              screenshots. You approve each action on your computer.
            </p>
            <a
              href="/Tovaro-Windows-source.zip"
              download
              className="mt-8 inline-flex items-center justify-center gap-3 rounded-xl bg-[#111110] px-6 py-4 font-semibold text-white shadow-md hover:bg-zinc-800 motion-safe:transition-transform motion-safe:active:scale-[0.98]"
            >
              <ArrowDownToLine size={18} />
              Download source ZIP
            </a>
            <p className="mt-4 text-[13px] text-zinc-500">
              MIT license · Local build required · Unsigned
            </p>
          </div>
          <DesktopArt />
        </Intro>
        <section className="mt-16 border-t border-black/[0.06] pt-12">
          <h2 className="mb-7 text-[32px] font-bold tracking-[-0.05em]">
            Set up the assistant
          </h2>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <ol className="grid min-w-0 gap-4">
              {steps.map(({ icon: Icon, title, body, code }, i) => (
                <li className="min-w-0" key={title}>
                  <RevealCard className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8">
                    <div className="flex items-center gap-3">
                      <Icon strokeWidth={1.6} size={20} />
                      <h3 className="text-[19px] font-bold tracking-tight">
                        {title}
                      </h3>
                      <span className="ml-auto font-mono text-[12px] text-zinc-500">
                        0{i + 1}
                      </span>
                    </div>
                    <p className="mt-4 leading-relaxed text-zinc-600 [&_code]:text-[13px] [&_code]:text-zinc-900">
                      {body}
                    </p>
                    {code && <Snippet code={code} label="PowerShell" />}
                  </RevealCard>
                </li>
              ))}
            </ol>
            <aside className="space-y-5 rounded-2xl border border-black/[0.06] bg-[#F7F7F5] p-7 lg:sticky lg:top-28">
              <div className="flex items-center gap-2">
                <ShieldCheck size={19} />
                <h3 className="font-bold">Emergency stop</h3>
              </div>
              <div
                aria-label="Ctrl+Alt+Esc"
                className="flex items-center gap-2"
              >
                {["Ctrl", "Alt", "Esc"].map((key) => (
                  <kbd
                    key={key}
                    className="rounded-lg border border-b-2 border-black/10 bg-white px-3 py-2 font-mono text-[13px] shadow-xs"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
              <p className="text-[14px] leading-relaxed text-zinc-600">
                Press Ctrl+Alt+Esc to stop the agent locally. Revoke access in
                Studio to block future requests. Completed actions cannot be
                undone.
              </p>
              <p className="border-t border-black/[0.06] pt-5 text-[14px] leading-relaxed text-zinc-600">
                Screenshots stay in your Tovaro folder. Speech recognition runs
                offline by default.
              </p>
              <Link
                className="inline-flex items-center gap-2 text-[14px] font-semibold hover:underline"
                href="/docs#desktop"
              >
                Read the docs <ArrowRight size={15} />
              </Link>
            </aside>
          </div>
        </section>
      </main>
    </PublicFrame>
  );
}
