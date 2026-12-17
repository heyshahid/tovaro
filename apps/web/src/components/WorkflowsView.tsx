"use client";

import React, { useState } from "react";
import { Plus, Copy, Trash2, RefreshCw, Scissors } from "lucide-react";

export interface RepurposeWorkflowItem {
  id: string;
  name: string;
  source_platform: string;
  source_content_type: string;
  destination_platform: string;
  publish_mode: string;
  remove_watermark: boolean;
  burn_captions: boolean;
  is_active: boolean;
  queue_count: number;
}

interface WorkflowsViewProps {
  workflows: RepurposeWorkflowItem[];
  onCreate: (payload: {
    name: string;
    source_platform: string;
    source_content_type: string;
    destination_platform: string;
    publish_mode: string;
    remove_watermark: boolean;
    burn_captions: boolean;
  }) => Promise<void>;
  onToggle: (id: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onManualFetch: (id: string) => Promise<void>;
}

export function WorkflowsView({
  workflows,
  onCreate,
  onToggle,
  onDuplicate,
  onDelete,
  onManualFetch,
}: WorkflowsViewProps) {
  const [search, setSearch] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [optionTab, setOptionTab] = useState<"general" | "video" | "schedule" | "backup">("general");

  const [name, setName] = useState("");
  const [mediaType, setMediaType] = useState("Video");
  const [source, setSource] = useState("youtube");
  const [dest, setDest] = useState("instagram");
  const [mode, setMode] = useState("auto");
  const [removeWatermark, setRemoveWatermark] = useState(true);
  const [burnCaptions, setBurnCaptions] = useState(true);

  const [clipsOpen, setClipsOpen] = useState(false);
  const [clipLength, setClipLength] = useState(55);

  const samePlatform = source === dest;
  const filtered = workflows.filter(
    (w) =>
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.source_platform.toLowerCase().includes(search.toLowerCase()) ||
      w.destination_platform.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Bar: Search + Create Workflow + Clips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          placeholder="Search workflows..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-64 px-3 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)]"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setClipsOpen((v) => !v)}
            className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] inline-flex items-center gap-1.5"
          >
            <Scissors size={14} />
            Create Clips
          </button>
          <button
            type="button"
            onClick={() => {
              setWizardOpen((v) => !v);
              setStep(1);
            }}
            className="h-9 px-3.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            Create Workflow
          </button>
        </div>
      </div>

      {/* 4-Step Create Workflow Wizard */}
      {wizardOpen && (
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--panel)] space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div className="text-sm font-semibold text-[var(--text)]">
              Create Workflow — Step {step} of 4
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              Only process content your connected account owns.
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <div className="text-xs font-medium text-[var(--text)]">1. Select Media Type</div>
              <div className="flex flex-wrap gap-2">
                {["Video", "Photo/Carousel", "Story", "Audio"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMediaType(t)}
                    className={`px-3 py-1.5 rounded-lg border text-xs ${
                      mediaType === t
                        ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5] font-medium"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="text-xs font-medium text-[var(--text)]">2. Choose Source</div>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
              >
                <option value="youtube">YouTube Channel / Playlist</option>
                <option value="instagram">Instagram Reels</option>
                <option value="facebook">Facebook Reels / Page</option>
                <option value="tiktok">TikTok</option>
                <option value="google_drive">Google Drive Folder</option>
              </select>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="text-xs font-medium text-[var(--text)]">3. Choose Destination</div>
              <select
                value={dest}
                onChange={(e) => setDest(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
              >
                <option value="instagram">Instagram Reels</option>
                <option value="youtube">YouTube Shorts</option>
                <option value="facebook">Facebook Reels</option>
                <option value="linkedin">LinkedIn</option>
                <option value="tiktok">TikTok</option>
              </select>
              {samePlatform && (
                <div className="text-xs text-rose-600">
                  Source and destination cannot be the same platform ({source}).
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex gap-2 border-b border-[var(--border)] pb-2">
                {(["general", "video", "schedule", "backup"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setOptionTab(tab)}
                    className={`px-3 py-1 rounded-md text-xs capitalize ${
                      optionTab === tab
                        ? "bg-indigo-50 text-[#4F46E5] font-medium"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              {optionTab === "general" && (
                <input
                  type="text"
                  placeholder="Workflow name (e.g. YouTube to IG Reels)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
                />
              )}
              {optionTab === "video" && (
                <div className="flex gap-4 text-xs text-[var(--muted)]">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={removeWatermark}
                      onChange={(e) => setRemoveWatermark(e.target.checked)}
                    />
                    Remove watermark
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={burnCaptions}
                      onChange={(e) => setBurnCaptions(e.target.checked)}
                    />
                    Burn-in captions
                  </label>
                </div>
              )}
              {optionTab === "schedule" && (
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)]"
                >
                  <option value="auto">Publish immediately</option>
                  <option value="scheduled">Scheduled time slots</option>
                </select>
              )}
              {optionTab === "backup" && (
                <div className="text-xs text-[var(--muted)]">
                  Optional: Save a copy to Google Drive / Dropbox when connected.
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs disabled:opacity-40"
            >
              Back
            </button>
            {step < 4 ? (
              <button
                type="button"
                disabled={step === 3 && samePlatform}
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="px-4 py-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-medium disabled:opacity-40"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                disabled={!name.trim() || samePlatform}
                onClick={async () => {
                  await onCreate({
                    name: name.trim(),
                    source_platform: source,
                    source_content_type: mediaType,
                    destination_platform: dest,
                    publish_mode: mode,
                    remove_watermark: removeWatermark,
                    burn_captions: burnCaptions,
                  });
                  setName("");
                  setWizardOpen(false);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-medium disabled:opacity-40"
              >
                Activate Workflow
              </button>
            )}
          </div>
        </div>
      )}

      {/* Two-Panel Clips Tool */}
      {clipsOpen && (
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--panel)] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center text-xs text-[var(--muted)] min-h-[140px]">
            Video Player Preview (Connect YouTube video to scrub & clip)
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text)]">Snippets</span>
              <label className="text-xs text-[var(--muted)]">
                Default length (s):{" "}
                <input
                  type="number"
                  value={clipLength}
                  onChange={(e) => setClipLength(Number(e.target.value) || 55)}
                  className="w-16 px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
                />
              </label>
            </div>
            <p className="text-xs text-[var(--muted)]">
              No snippets yet. Auto-create from timestamps or add a {clipLength}s clip.
            </p>
          </div>
        </div>
      )}

      {/* Workflows Table */}
      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--panel)] text-center space-y-3">
          <div className="text-sm font-medium text-[var(--text)]">No workflows yet</div>
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white text-xs font-medium"
          >
            Create Workflow
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] divide-y divide-[var(--border)]">
          {filtered.map((wf) => (
            <div key={wf.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-[var(--text)]">{wf.name}</div>
                <div className="text-xs text-[var(--muted)]">
                  {wf.source_platform.toUpperCase()} → {wf.destination_platform.toUpperCase()} ·{" "}
                  {wf.publish_mode} · {wf.queue_count} queued
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Manual fetch"
                  onClick={() => onManualFetch(wf.id)}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  type="button"
                  title="Duplicate"
                  onClick={() => onDuplicate(wf.id)}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <Copy size={14} />
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onDelete(wf.id)}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(wf.id)}
                  className={`px-3 py-1 rounded-full text-xs border ${
                    wf.is_active
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {wf.is_active ? "Active" : "Paused"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
