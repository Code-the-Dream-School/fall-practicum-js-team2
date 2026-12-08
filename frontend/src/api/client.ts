import { AuthError, authHeaders, TOKEN_KEY } from "../lib/auth";

const envUrl = import.meta.env.VITE_API_URL;

if (!envUrl && !import.meta.env.DEV) {
  console.error("VITE_API_URL is not set. API requests will fail.");
}

export const API_BASE = envUrl ?? (import.meta.env.DEV ? "http://localhost:8080" : "");


export function apiUrl(path: string): string {
  const base = API_BASE.replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const url = apiUrl(path);
  const headers = { ...authHeaders(), ...options.headers };
  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = "/login";
    throw new AuthError();
  }
  return response;
}
