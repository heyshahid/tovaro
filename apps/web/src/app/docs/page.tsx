import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import DocsNav from "@/components/DocsNav";
import { PublicFrame, Intro, Snippet } from "@/components/PublicFrame";
import { RevealCard } from "@/components/workspace/Motion";
export const metadata = {
  title: "Documentation",
  alternates: { canonical: "/docs" },
};

const sections = [
  ["setup", "Local setup"],
  ["web", "Web app"],
  ["docker", "Docker"],
  ["oauth", "OAuth callbacks"],
  ["desktop", "Desktop agent"],
];
const content = [
  <>
    <p>
      Install Python 3.13 and Node.js 22 or later, then clone the{" "}
      <a href="https://github.com/heyshahid/tovaro">Tovaro repository</a>. Open
      PowerShell in the project root. These commands use a local SQLite database
      and keep live sending off.
    </p>
    <Snippet
      label="PowerShell · API"
      code={String.raw`cd apps/api
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:DATABASE_URL = "sqlite:///./acc.db"
$env:DATABASE_URL_UNPOOLED = $null
$env:LIVE_SENDING_ENABLED = "false"
alembic upgrade head
python -m uvicorn app.main:app --no-access-log`}
    />
    <p>
      Check <code>localhost:8000/ready</code> for database connectivity. To
      process scheduled tasks, open a second terminal in <code>apps/api</code>,
      activate the same environment and export the same database and sending
      settings. Run one worker with <code>python -m app.worker</code>.
    </p>
  </>,
  <>
    <p>
      Open another terminal at the repository root. The web app proxies{" "}
      <code>/api</code> and <code>/health</code> to the local API on port 8000.
    </p>
    <Snippet
      label="PowerShell · Web"
      code={"cd apps/web\nnpm ci\nnpm run dev"}
    />
    <p>
      Open <code>http://localhost:3000</code>. Configure SMTP for verification
      emails. Once signed in, create a workspace in{" "}
      <Link href="/account">Account</Link> and draft a page in{" "}
      <Link href="/studio">Studio</Link>.
    </p>
    <p>
      For a custom local API origin, set <code>API_URL</code>. Match{" "}
      <code>APP_URL</code> and <code>NEXT_PUBLIC_SITE_URL</code> to your public
      web origin.
    </p>
  </>,
  <>
    <p>
      For a containerized setup, create a private <code>.env</code> at the
      repository root. Set <code>POSTGRES_PASSWORD</code>,{" "}
      <code>SECRET_KEY</code> and <code>ENCRYPTION_KEY</code> using the{" "}
      <a href="/environment-reference.txt">environment reference</a>.
    </p>
    <Snippet label="Repository root" code="docker compose up --build" />
    <p>
      Keep the PostgreSQL volume between runs. Back up existing data before
      applying upgrades. Moving from SQLite requires a separate data import.
    </p>
  </>,
  <>
    <p>
      Register each callback under your public HTTPS origin. Store client IDs
      and secrets on the API. Google and GitHub handle sign-in. For channel
      access, enable the YouTube Data API separately.
    </p>
    <div className="divide-y divide-black/[0.06] overflow-hidden rounded-xl border border-black/[0.06] bg-white">
      {[
        ["Google", "/api/v1/auth/oauth/google"],
        ["GitHub", "/api/v1/auth/oauth/github"],
        ["YouTube", "/api/v1/connections/youtube/callback"],
      ].map(([name, path]) => (
        <div
          key={name}
          className="flex flex-wrap items-center justify-between gap-2 p-4"
        >
          <b className="text-[14px]">{name}</b>
          <code className="min-w-0 [overflow-wrap:anywhere]">{path}</code>
        </div>
      ))}
    </div>
  </>,
  <>
    <p>
      Build the Windows assistant locally, then use a five-minute code from
      Studio to pair your computer. Review each action on the device before it
      runs.
    </p>
    <Link className="inline-flex items-center gap-2" href="/download">
      Windows setup guide <ArrowRight size={15} />
    </Link>
  </>,
];
export default function Page() {
  return (
    <PublicFrame>
      <main className="mx-auto grid max-w-[1160px] items-start gap-10 px-5 py-10 sm:px-10 lg:grid-cols-[218px_minmax(0,1fr)] lg:gap-24 lg:py-20">
        <aside className="space-y-5 lg:sticky lg:top-28">
          <h2 className="px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            On this page
          </h2>
          <DocsNav sections={sections} />
          <a
            href="/environment-reference.txt"
            className="hidden items-center gap-2 border-t border-black/[0.06] px-3 pt-5 text-[13px] font-medium text-zinc-600 hover:text-black lg:flex"
          >
            Environment reference <ArrowUpRight size={14} />
          </a>
        </aside>
        <div className="min-w-0 max-w-[730px]">
          <Intro className="pb-10">
            <h1 className="text-[clamp(34px,5vw,56px)] font-bold leading-tight tracking-[-0.055em]">
              Documentation
            </h1>
            <p className="mt-4 max-w-[565px] text-pretty text-[18px] leading-relaxed text-zinc-600">
              Run Tovaro locally, connect your accounts, and set up the Windows
              assistant.
            </p>
          </Intro>
          {sections.map(([id, title], i) => (
            <section
              id={id}
              key={id}
              className="scroll-mt-24 border-t border-black/[0.06] py-10"
            >
              <RevealCard className="space-y-5 leading-[1.8] text-zinc-600 [&_a]:font-semibold [&_a]:text-[#111110] [&_a]:underline [&_a]:decoration-zinc-300 [&_a]:underline-offset-4 [&_p_code]:break-words [&_p_code]:rounded [&_p_code]:bg-black/[0.04] [&_p_code]:px-1.5 [&_code]:text-[13px] [&_code]:text-zinc-800">
                <h2 className="flex items-center gap-4 text-[26px] font-bold leading-tight tracking-[-0.04em] text-[#111110]">
                  <span className="font-mono text-[13px] font-medium tracking-normal text-zinc-500">
                    0{i + 1}
                  </span>
                  {title}
                </h2>
                {content[i]}
              </RevealCard>
            </section>
          ))}
        </div>
      </main>
    </PublicFrame>
  );
}
