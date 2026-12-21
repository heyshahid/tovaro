"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Config = {
  name: string;
  source_platform: string;
  source_content_type: string;
  destination_platform: string;
  publish_mode: string;
  remove_watermark: boolean;
  burn_captions: boolean;
};
type Action = (id: string) => Promise<void>;
type Props = {
  workspace: string;
  workflows: (Config & { id: string; is_active: boolean })[];
  onCreate: (payload: Config) => Promise<void>;
  onManualFetch: Action;
  onDelete: Action;
  onToggle: Action;
  onDuplicate: Action;
};
export function WorkflowsView({
  workspace,
  workflows,
  onCreate,
  onManualFetch,
  onDelete,
  onToggle,
  onDuplicate,
}: Props) {
  const router = useRouter();
  const [query, search] = useState("");
  const [message, tell] = useState("");
  const [items, show] = useState<
    { id: string; title: string; caption: string }[]
  >([]);
  async function load(id: string, fetchNew = false) {
    try {
      if (fetchNew) await onManualFetch(id);
      const rows = await api("/workflows/" + id + "/items");
      show(rows);
      tell(rows.length + " imported sources");
    } catch (err) {
      tell(String(err));
    }
  }
  return (
    <main className="paper workspace">
      <h2>Repurpose Hub</h2>
      <Link href="/studio#Content">
        Create drafts from media, text or a URL →
      </Link>
      <p>
        Import recent YouTube titles and descriptions for review. Select a
        source to generate copy in Studio.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const data = new FormData(f);
          try {
            await onCreate({
              name: String(data.get("name")),
              source_platform: "youtube",
              source_content_type: "video",
              destination_platform: String(data.get("destination")),
              publish_mode: "review",
              remove_watermark: false,
              burn_captions: false,
            });
            f.reset();
          } catch (err) {
            tell(String(err));
          }
        }}
      >
        <label>
          YouTube →{" "}
          <select name="destination">
            {["instagram", "tiktok", "facebook", "linkedin", "x"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <input name="name" placeholder="Workflow name" required />
        <button disabled={!workspace}>Save workflow</button>
      </form>
      <input
        placeholder="Search workflows"
        onChange={(e) => search(e.target.value)}
      />
      {workflows
        .filter((w) => w.name.toLowerCase().includes(query.toLowerCase()))
        .map((w) => (
          <article key={w.id}>
            <strong>{w.name}</strong> · {w.source_platform} →{" "}
            {w.destination_platform}
            <div className="resources">
              <button disabled={!w.is_active} onClick={() => load(w.id, true)}>
                Import
              </button>
              <button onClick={() => load(w.id)}>Sources</button>
              <button onClick={() => onDuplicate(w.id)}>Duplicate</button>
              <button onClick={() => onToggle(w.id)}>
                {w.is_active ? "Pause" : "Enable"}
              </button>
              <button
                onClick={() => {
                  if (confirm("Remove workflow?")) {
                    show([]);
                    onDelete(w.id);
                  }
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      <p role="status">{message}</p>
      {items.map((i) => (
        <article key={i.id}>
          <strong>{i.title}</strong>
          <p>{i.caption.slice(0, 200)}</p>
          <button
            onClick={() => {
              sessionStorage.setItem(
                "source:" + workspace,
                i.title + "\n" + i.caption,
              );
              router.push("/studio#Content");
            }}
          >
            Use in Studio →
          </button>
        </article>
      ))}
      {workspace && <ClipMarkers workspace={workspace} />}
    </main>
  );
}
function ClipMarkers({ workspace }: { workspace: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [file, choose] = useState("");
  const [id, setId] = useState("");
  const [start, mark] = useState(0);
  const [error, tell] = useState("");
  const [clips, save] = useState<
    { id: string; title: string; start_sec: number; end_sec: number }[]
  >([]);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file);
    },
    [file],
  );
  return (
    <section>
      <h2>Clip markers</h2>
      <p>
        Open a local video, mark the start, then scrub to the end and save the
        range. Only titles and timestamps are stored.
      </p>
      <input
        type="file"
        accept="video/*"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const key = Array.from(
            new Uint8Array(
              await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(
                  [f.name, f.size, f.lastModified].join(":"),
                ),
              ),
            ),
          )
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
          choose(URL.createObjectURL(f));
          setId(key);
          mark(0);
          save([]);
          try {
            save(await api("/workspaces/" + workspace + "/clips/" + key));
          } catch (e) {
            tell(String(e));
          }
        }}
      />
      {file && (
        <>
          <video controls src={file} ref={player} className="w-full max-h-80" />
          <button
            onClick={() => mark(Math.floor(player.current?.currentTime || 0))}
          >
            Mark start · {start}s
          </button>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const clip = await api("/clips", {
                  workspace_id: workspace,
                  source_item_id: id,
                  title: new FormData(e.currentTarget).get("title"),
                  start_sec: start,
                  end_sec: Math.ceil(player.current?.currentTime || 0),
                });
                save([...clips, clip]);
                tell("Saved");
              } catch (e) {
                tell(String(e));
              }
            }}
          >
            <input required name="title" placeholder="Clip title" />
            <button>Save current end</button>
          </form>
        </>
      )}
      <p role="status">{error}</p>
      {clips.map((c) => (
        <button
          key={c.id}
          onClick={() => {
            if (player.current) player.current.currentTime = c.start_sec;
          }}
        >
          {c.title} · {c.start_sec}–{c.end_sec}s
        </button>
      ))}
    </section>
  );
}
