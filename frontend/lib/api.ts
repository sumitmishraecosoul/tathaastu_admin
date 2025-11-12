const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface ApiRequestOptions<TBody = unknown> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  data?: TBody;
  token?: string | null;
  headers?: HeadersInit;
  cache?: RequestCache;
  nextOptions?: RequestInit["next"];
}

export async function apiRequest<TResponse = unknown, TBody = unknown>(
  path: string,
  options: ApiRequestOptions<TBody> = {}
): Promise<TResponse> {
  const { method = "GET", data, token, headers, cache, nextOptions } = options;

  const requestHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...(headers || {}),
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const requestInit: RequestInit = {
    method,
    headers: requestHeaders,
    cache,
  };

  if (data !== undefined) {
    requestInit.body = JSON.stringify(data);
  }

  if (nextOptions) {
    requestInit.next = nextOptions;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, requestInit);
  const contentType = response.headers.get("content-type");
  const isJson = contentType && contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "string" ? payload : payload?.message || "Request failed";
    throw new Error(message);
  }

  return payload as TResponse;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

