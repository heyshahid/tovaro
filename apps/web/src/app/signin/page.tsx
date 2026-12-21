"use client";

import React, { useState } from "react";

import { useRouter } from "next/navigation";

import { AuthPanel } from "@/components/AuthPanel";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(
          typeof data.detail === "string"
            ? data.detail
            : "Invalid email or password",
        );
        return;
      }
      router.replace(sessionStorage.invite ? "/onboarding" : "/dashboard");
    } catch {
      setError("Could not reach the API server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPanel
      mode="signin"
      loading={loading}
      error={error}
      onSubmit={handleSubmit}
    >
      <div>
        <label htmlFor="email">Email</label>
        <input
          type="email"
          required
          id="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
        />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input
          type="password"
          required
          id="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
      </div>
    </AuthPanel>
  );
}
