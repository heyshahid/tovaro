export const channels = {
  youtube: "YouTube",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
  tiktok: "TikTok",
  facebook: "Facebook",
} as const;
export type Channel = keyof typeof channels;
export const statuses = {
  idea: "Ideas",
  draft: "Drafting",
  review: "In Review",
  scheduled: "Scheduled",
  published: "Published",
} as const;
export type ItemStatus = keyof typeof statuses;
export const blockTypes = ["h1", "h2", "text", "checklist", "callout"] as const;
export type BlockType = (typeof blockTypes)[number];
export interface PageBlock {
  id: string;
  type: BlockType;
  text: string;
  checked?: boolean;
}
export interface ContentItem {
  id: string;
  title: string;
  channel: Channel;
  status: ItemStatus;
  scheduledDate: string;
  scheduledTime: string;
  blocks: PageBlock[];
}
export interface ViewProps {
  items: ContentItem[];
  onOpen: (id: string) => void;
}
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
