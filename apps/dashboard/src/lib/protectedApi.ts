import { supabase } from "./supabaseClient";

export class ProtectedApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ProtectedApiError";
    this.status = status;
  }
}

type QueryValue = string | number | boolean | null | undefined;

type HttpMethod = "GET" | "PATCH" | "DELETE";

interface RequestOptions {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

interface BodyRequestOptions extends RequestOptions {
  /** Sent as JSON. */
  body: unknown;
}

const NOT_JSON_MESSAGE =
  "The dashboard received a web page instead of data. The API address is probably not set up for this deployment.";

/** Where /api requests go. Empty means the dashboard's own address, via a proxy or a rewrite. */
const API_BASE = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

function isJson(response: Response): boolean {
  return (response.headers.get("content-type") ?? "").includes("json");
}

async function getAccessToken(): Promise<string> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new ProtectedApiError(
      "Unable to retrieve your authentication session. Please sign in again.",
      401,
    );
  }

  if (!session?.access_token) {
    throw new ProtectedApiError(
      "Your session has expired. Please sign in again.",
      401,
    );
  }

  return session.access_token;
}

async function protectedApiRequest<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<T> {
  const accessToken = await getAccessToken();

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(normalizedPath, API_BASE || window.location.origin);

  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const hasBody = options.body !== undefined;

  const response = await fetch(url, {
    method,
    // Admin data is private and always fresh: never saved or reused.
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
    },
    body: hasBody ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (response.status === 401) {
    throw new ProtectedApiError(
      "Authentication failed. Please sign in again.",
      401,
    );
  }

  if (response.status === 403) {
    throw new ProtectedApiError(
      method === "GET"
        ? "Administrator access is required to view analytics."
        : "Administrator access is required to make this change.",
      403,
    );
  }

  if (!response.ok) {
    let message = !isJson(response)
      ? NOT_JSON_MESSAGE
      : method === "GET"
        ? `Analytics request failed (${response.status}).`
        : `The request failed (${response.status}).`;

    if (isJson(response)) {
      try {
        const body: unknown = await response.json();

        if (
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
        ) {
          message = body.error;
        } else if (
          typeof body === "object" &&
          body !== null &&
          "detail" in body &&
          typeof body.detail === "string"
        ) {
          message = body.detail;
        }
      } catch {
        // Keep the fallback message when the body cannot be read.
      }
    }

    throw new ProtectedApiError(message, response.status);
  }

  // A successful response with no content, such as 204.
  if (response.status === 204) {
    return undefined as T;
  }

  if (!isJson(response)) {
    throw new ProtectedApiError(NOT_JSON_MESSAGE, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ProtectedApiError(
      "The server sent a reply that could not be read.",
      response.status,
    );
  }
}

export async function protectedApiGet<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return protectedApiRequest<T>("GET", path, options);
}

export async function protectedApiPatch<T>(
  path: string,
  options: BodyRequestOptions,
): Promise<T> {
  return protectedApiRequest<T>("PATCH", path, options);
}

export async function protectedApiDelete<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return protectedApiRequest<T>("DELETE", path, options);
}