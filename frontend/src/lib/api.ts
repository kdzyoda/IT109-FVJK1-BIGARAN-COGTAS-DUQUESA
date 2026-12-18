export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string[]>;

  constructor(message: string, status: number, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = { method?: string; body?: unknown; token?: string | null };

export async function apiRequest<T>(path: string, options: Options = {}): Promise<T> {
  const body = options.body instanceof FormData ? options.body : JSON.stringify(options.body);
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check that the backend is running.", 0);
  }

  const data = await res.json().catch(() => null);
  if (res.status === 204) return undefined as T;

  if (res.status === 429) {
    throw new ApiError("Too many attempts. Please wait a minute and try again.", 429);
  }
  if (!data || typeof data !== "object") {
    throw new ApiError("Unexpected API response. Check the backend URL.", res.status);
  }
  if (!res.ok || data.success === false) {
    throw new ApiError(data.message ?? "Something went wrong.", res.status, data.errors ?? {});
  }
  return data as T;
}

type Page<T> = { data: T[]; last_page: number };

export async function fetchAllPages<T>(path: string, token: string): Promise<T[]> {
  const records: T[] = [];
  const separator = path.includes("?") ? "&" : "?";
  let page = 1;
  let lastPage: number;

  do {
    const response = await apiRequest<{ data: Page<T> }>(
      `${path}${separator}page=${page}`,
      { token }
    );
    const result = response?.data;
    if (!Array.isArray(result?.data) || !Number.isSafeInteger(result.last_page) || result.last_page < 1) {
      throw new ApiError("The server returned an invalid list. Please try again.", 502);
    }
    records.push(...result.data);
    lastPage = result.last_page;
    page += 1;
  } while (page <= lastPage);

  return records;
}
