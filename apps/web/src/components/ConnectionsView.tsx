"use client";

import React from "react";

export interface ConnectionCard {
  platform: string;
  label: string;
  implemented: boolean;
  role: string;
  status: string;
  account_id: string | null;
  account_name: string | null;
  quota_remaining: number | null;
  scopes: { scope: string; reason: string }[];
}

interface ConnectionsViewProps {
  connections: ConnectionCard[];
  onConnectYouTube: () => void;
  onDisconnect: (accountId: string) => void;
}

export function ConnectionsView({
  connections,
  onConnectYouTube,
  onDisconnect,
}: ConnectionsViewProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {connections.map((c) => (
          <div
            key={c.platform}
            className="p-5 rounded-2xl border border-white/[0.08] bg-[#12121A] flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {c.label}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-[#9BA0AA] uppercase">
                  {c.role}
                </span>
              </div>
              <div className="text-xs text-[#9BA0AA] mt-2">
                Status:{" "}
                <span className="text-white">
                  {c.status.replaceAll("_", " ")}
                </span>
              </div>
              {c.account_name && (
                <div className="text-xs text-[#9BA0AA] mt-1">
                  Account: <span className="text-white">{c.account_name}</span>
                </div>
              )}
              {c.quota_remaining !== null && (
                <div className="text-xs text-[#9BA0AA] mt-1">
                  Daily quota remaining: {c.quota_remaining}
                </div>
              )}
              {c.scopes.length > 0 && (
                <div className="text-[11px] text-[#9BA0AA] mt-2 border-t border-white/[0.06] pt-2">
                  Scope: {c.scopes[0].reason}
                </div>
              )}
            </div>

            <div>
              {!c.implemented ? (
                <span className="inline-block text-xs text-[#9BA0AA]">
                  Not available yet
                </span>
              ) : c.status === "connected" && c.account_id ? (
                <button
                  type="button"
                  onClick={() => onDisconnect(c.account_id!)}
                  className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-xs font-medium text-white hover:bg-white/10"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onConnectYouTube}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-xs font-medium text-white hover:opacity-95"
                >
                  Connect {c.label}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
