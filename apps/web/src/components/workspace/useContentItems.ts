import { useEffect, useRef, useState } from "react";
import type { ContentItem, ItemStatus, PageBlock } from "@/types/workspace";

type Workspace = { id: string; name: string; role: string };
type Row = Pick<ContentItem, "id" | "title" | "status" | "channel"> & {
  scheduled_date: string | null;
  scheduled_time: string | null;
  blocks: (Omit<PageBlock, "text"> & { content: string })[];
};
function decode(row: Row): ContentItem {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    channel: row.channel,
    scheduledDate: row.scheduled_date ?? "",
    scheduledTime: row.scheduled_time ?? "",
    blocks: row.blocks.map(({ content, ...rest }) => ({
      ...rest,
      text: content,
    })),
  };
}
type Changes = Partial<Omit<Row, "id">>;
function changes(old: ContentItem, next: ContentItem): Changes {
  const patch: Changes = {};
  if (next.title !== old.title) patch.title = next.title;
  if (next.status !== old.status) patch.status = next.status;
  if (next.channel !== old.channel) patch.channel = next.channel;
  if (next.scheduledDate !== old.scheduledDate)
    patch.scheduled_date = next.scheduledDate || null;
  if (next.scheduledTime !== old.scheduledTime)
    patch.scheduled_time = next.scheduledTime || null;
  if (next.blocks !== old.blocks)
    patch.blocks = next.blocks.map(({ text, ...rest }) => ({
      ...rest,
      content: text,
    }));
  return patch;
}
async function request(
  url: string,
  workspace?: string,
  method = "GET",
  body?: Changes,
  signal?: AbortSignal,
) {
  const headers = new Headers();
  if (workspace) headers.set("X-Workspace-Id", workspace);
  if (body) headers.set("Content-Type", "application/json");
  const response = await fetch(url, {
    method,
    headers,
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) {
    if (response.status === 401) throw Error("Sign in to access Studio.");
    if (response.status === 403)
      throw Error("You do not have access to this workspace.");
    if (response.status === 422)
      throw Error("Check your page title, blocks and schedule.");
    throw Error("Studio request failed (" + response.status + ").");
  }
  if (response.status !== 204) return response.json();
}

export function useContentItems(endpoint: string) {
  const [workspace, setWorkspace] = useState<Workspace>();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState("");
  const pending = useRef(new Map<string, Changes>());
  const writing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const spaces: Workspace[] = await request(
        "/api/v1/workspaces",
        undefined,
        "GET",
        undefined,
        signal,
      );
      const active =
        spaces.find((s) => s.id === localStorage.workspace) ?? spaces[0];
      if (!active) throw Error("Create a workspace to start planning content.");
      const pages: Row[] = await request(
        endpoint,
        active.id,
        "GET",
        undefined,
        signal,
      );
      if (signal.aborted) return;
      localStorage.workspace = active.id;
      setItems(pages.map(decode));
      setWorkspace(active);
    }
    load().catch((e) => {
      if (!signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [endpoint]);

  // Coalesce keystrokes and serialize writes. Keep failed changes for explicit retry.
  async function flush() {
    if (writing.current || !workspace) return;
    writing.current = true;
    setFailed("");
    try {
      while (pending.current.size) {
        const [id, patch] = pending.current.entries().next().value!;
        pending.current.delete(id);
        try {
          await request(endpoint + "/" + id, workspace.id, "PATCH", patch);
        } catch (e) {
          pending.current.set(id, { ...patch, ...pending.current.get(id) });
          setFailed((e as Error).message);
          return;
        }
      }
      setSaving(false);
    } finally {
      writing.current = false;
    }
  }
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (pending.current.size || writing.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  function update(id: string, edit: Partial<ContentItem>) {
    const old = items.find((item) => item.id === id);
    if (!old) return;
    const next = { ...old, ...edit };
    const patch = changes(old, next);
    if (!Object.keys(patch).length) return;
    setItems((prev) => prev.map((item) => (item.id === id ? next : item)));
    pending.current.set(id, { ...pending.current.get(id), ...patch });
    setSaving(true);
    setFailed("");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, patch.status ? 0 : 300);
  }
  async function createPage(status: ItemStatus) {
    if (!workspace || busy) return;
    setBusy(true);
    setError("");
    try {
      const page = decode(
        await request(endpoint, workspace.id, "POST", {
          status,
          blocks: [{ id: "first", type: "text", content: "" }],
        }),
      );
      setItems((prev) => [...prev, page]);
      return page.id;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function deletePage(id: string) {
    if (
      !workspace ||
      busy ||
      saving ||
      !window.confirm("Delete this page permanently?")
    )
      return false;
    setBusy(true);
    setError("");
    try {
      await request(endpoint + "/" + id, workspace.id, "DELETE");
      setItems((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return {
    items,
    workspace,
    update,
    createPage,
    deletePage,
    error,
    busy,
    saving,
    failed,
    flush,
  };
}
