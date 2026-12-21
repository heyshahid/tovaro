export type User = {
  id: string;
  name: string;
  email: string;
  is_verified: boolean;
  role: string;
};
export type Space = { id: string; name: string; role: string };
export type Task = {
  id: string;
  kind: string;
  created: number;
  due: number;
  state: string;
  result?: string;
  body: {
    channel?: string;
    text?: string;
    thread?: string;
    action?: string;
    device?: string;
    subject?: string;
    recipients?: string[];
    score?: number;
    source?: string;
  };
};
export type Rule = {
  id: string;
  name: string;
  trigger: string;
  is_active: boolean;
  runs_count: number;
  config: {
    channels: string[];
    instructions: string;
    tone: string;
    start: string;
    end: string;
    handoff: string;
    model: string;
  };
};
export type Policy = {
  mode: "ask" | "auto" | "paused";
  limit: number;
  quiet: boolean;
  quiet_start: string;
  quiet_end: string;
  bounce: boolean;
};
export type Data = {
  policy: Policy;
  role: string;
  cap: number;
  quota: number;
  used: number;
  tier: string;
  paused: boolean;
  delivery: boolean;
  live: boolean;
  model?: { model: string; provider: string };
  members: { id: string; name: string }[];
  tasks: Task[];
  rules: Rule[];
  leads: {
    company: string;
    contact_email: string;
    id: string;
    verified: boolean;
  }[];
  messages: {
    id: string;
    thread_id: string;
    platform: string;
    sender: string;
    content: string;
    is_read: boolean;
    received_at: string;
  }[];
  threads: {
    id: string;
    assigned: string;
    status: string;
    tags: string;
    notes: string;
  }[];
  history: {
    id: string;
    action: string;
    created_at: string;
    resource: string;
  }[];
  devices: { id: string; state: string }[];
};
export type Context = {
  d: Data;
  root: string;
  busy: boolean;
  run: (path: string, payload: unknown, method?: string) => Promise<boolean>;
  go: (view: string) => void;
};
export function pending(d: Data) {
  return d.tasks.filter(
    (t) =>
      t.state === "draft" &&
      ["publish", "reply", "device", "batch"].includes(t.kind),
  );
}
export const platforms = [
  "YouTube",
  "Instagram",
  "TikTok",
  "LinkedIn",
  "Email",
  "Facebook",
  "X",
  "WhatsApp",
];
export const admin = (d: Data) => ["Owner", "Admin"].includes(d.role);
export const display = (value: string) => value.replaceAll("_", " ");
