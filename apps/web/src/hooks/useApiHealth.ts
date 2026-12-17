"use client";

import { useCallback, useEffect, useState } from "react";

export type ApiHealthState = "checking" | "connected" | "offline";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export function useApiHealth() {
  const [status, setStatus] = useState<ApiHealthState>("checking");
  const healthUrl = `${BASE_URL}/health`;

  const check = useCallback(async () => {
    setStatus((prev) => (prev === "connected" ? "connected" : "checking"));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(healthUrl, {
        signal: controller.signal,
        cache: "no-store",
      });
      setStatus(res.ok ? "connected" : "offline");
    } catch {
      setStatus("offline");
    } finally {
      clearTimeout(timer);
    }
  }, [healthUrl]);

  useEffect(() => {
    const initial = setTimeout(check, 0);
    const interval = setInterval(check, 15000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [check]);

  return { status, healthUrl, baseUrl: BASE_URL, retry: check };
}
