export const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export function request(path: string, options: RequestInit = {}) {
  return fetch(path, { credentials: "include", cache: "no-store", ...options });
}
export async function api(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
) {
  const r = await request(base + "/api/v1" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Request failed (" +
            r.status +
            "). Check the fields and your permissions.",
    );
  return data;
}
