// Server-side only: the browser never talks to the API. Pages and Server Actions call it here,
// forwarding the user's session, so the API can stay on the stack's private network.
import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE } from "./session";

export const API_URL = process.env.API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The API's error detail as one readable sentence: it may be text or a list of field errors. */
export function detailText(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        typeof item === "object" && item && "msg" in item ? String(item.msg) : String(item),
      )
      .join("; ");
  }
  return "Something went wrong.";
}

/** The visitor's address as an X-Forwarded-For header, for the API's per-address limits. Only the
 *  last entry: our proxy (Caddy, or Azure's ingress) wrote it; anything before it the visitor
 *  could have sent, and the API would otherwise take the first. */
export async function visitorAddress(): Promise<Record<string, string>> {
  const address = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return address ? { "X-Forwarded-For": address } : {};
}

/** Whether this site sends email. Registering and resetting a password wait for an emailed link,
 *  so without email the pages do not offer them. Unknown (the API is down or slow): offer them,
 *  and the form reports the outage. The time limit keeps the front page up while the API is not. */
export async function emailWorks(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/auth/features`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    return response.ok ? Boolean((await response.json()).email) : true;
  } catch {
    return true;
  }
}

/** POST to a route that needs no session (password links, registration). */
export async function publicApi<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(await visitorAddress()) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(503, "The Indicium service cannot be reached. Try again in a moment.");
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new ApiError(response.status, detailText(detail.detail));
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

/** Call the API as the signed-in user. A missing or expired session goes to the sign-in page. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Cookie: `${SESSION_COOKIE}=${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(503, "The Indicium service cannot be reached. Try again in a moment.");
  }
  if (response.status === 401) redirect("/login");
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, detailText(body.detail));
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
