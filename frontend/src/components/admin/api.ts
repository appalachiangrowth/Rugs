export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Options = { method?: string; json?: unknown; form?: FormData };

/* talks to the backend; the sign-in cookie goes along by itself */
export async function api<T = void>(path: string, { method = "GET", json, form }: Options = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api" + path, {
      method,
      headers: json === undefined ? undefined : { "Content-Type": "application/json" },
      body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
    });
  } catch {
    throw new ApiError(0, "The server can’t be reached. Please check that the backend is running.");
  }
  if (r.status === 401 && !["/auth/login", "/auth/password", "/auth/email"].includes(path)) {
    location.href = "/admin/login";
    return new Promise(() => {});
  }
  const text = await r.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {}
  if (!r.ok) {
    const m = (body as { message?: string | string[] } | undefined)?.message;
    const known: Record<number, string> = {
      413: "This photo is too big. Please use one under 25 MB.",
      429: "Too many tries. Please wait a minute.",
      500: "The server had a problem. Please check that the backend is running.",
    };
    throw new ApiError(r.status, known[r.status] ?? (Array.isArray(m) ? m[0] : m) ?? "Something went wrong. Please try again.");
  }
  return body as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
