// Otar live API — https://api.otarapp.ir/api/v1
// Endpoints/methods taken from ~/workspace/your_files/otar-api-inventory.md
// (extracted from the Flutter bundle + verified live). No own backend.
export const API_BASE = "https://api.otarapp.ir/api/v1";
export const SAVEH_UUID = "bba58362-f125-4b49-bdd9-7b10731cfa61";
export const MAMUNIYEH_UUID = "b3e7c1a4-9f2d-4e8b-a6c5-1d4f7e2a9b3c";
export const MARKAZI_UUID = "2abeae45-0303-4a2b-b6d4-769db152fb2a";

export interface Province { uuid: string; name: string }
export interface City { uuid: string; name: string; latitude?: string; longitude?: string; provinceUuid?: string }
export interface Category {
  uuid: string; name: string; isSelectable?: boolean; image?: string | null;
  parentUuid?: string | null; recursiveBusinessesCount?: number;
}
export interface WorkingHour { uuid?: string; daysOfWeek: number; openTime: string; closeTime: string }
export interface Picture { uuid: string; picturePath: string }
export interface Business {
  uuid: string; userUuid?: string; username?: string; title: string; bio?: string | null;
  address?: string | null; latitude?: number | null; longitude?: number | null;
  postalCode?: string | null; webSiteUrl?: string | null; landlineNumber?: string | null;
  mobileNumber?: string | null; commentsCount?: number; averageRating?: number | null;
  status?: string; isActive?: boolean; createdAt?: string; updatedAt?: string;
  nearestCityUuid?: string | null; nearestCityName?: string | null;
  provinceName?: string | null; provinceUuid?: string | null;
  firstPicturePath?: string | null; firstPictureUuid?: string | null;
  isSaved?: boolean; distance?: number | null; firstname?: string | null; lastname?: string | null;
  pictures?: Picture[]; categories?: Category[]; workingHours?: WorkingHour[];
  nearestCity?: City | null;
}
export interface CommentItem {
  uuid: string; content: string; createdAt: string; user?: string | { firstname?: string; lastname?: string; username?: string } | null;
  status?: string; replies?: CommentItem[];
}
export interface ProfileData {
  uuid?: string; username?: string; firstname?: string | null; lastname?: string | null;
  firstName?: string | null; lastName?: string | null; mobileNumber?: string | null;
  email?: string | null; nationalCode?: string | null; national_code?: string | null;
  birthDate?: string | null; avatar?: string | null; [k: string]: unknown;
}
export interface NotificationItem { uuid: string; title?: string; body?: string; message?: string; createdAt?: string; isRead?: boolean; readAt?: string | null }
export interface DeviceItem { uuid: string; name?: string; deviceName?: string; platform?: string; createdAt?: string; lastUsedAt?: string }

export interface Paged<T> { data: T[]; meta?: { total?: number; currentPage?: number; lastPage?: number; perPage?: number } }

/** «محبوب‌ترین» order (verified in the Flutter app): commentsCount desc, stable. */
export function sortPopular(list: Business[]) {
  return [...list].sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
}

// Installation ID — the Flutter app generates one UUID per install, stores
// it on the device and sends it as X-Installation-Id. The API requires it:
// POST /auth/login/mobile without it answers 422 validation_error
// ("The X-Installation-Id header is required."), verified live 2026-12-05.
// Same localStorage key the notifications page already used.
const INSTALLATION_KEY = "otar_installation_id";
export function getInstallationId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem(INSTALLATION_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(INSTALLATION_KEY, id); }
    return id;
  } catch { return ""; }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * fetch with a hard per-attempt timeout and retries for idempotent reads.
 * Why: on some networks (seen on the user's Mac 2026-12-06) connections to
 * api.otarapp.ir get reset mid-flight (ECONNRESET) or hang for ~100s —
 * a single bare fetch then fails the whole page or blocks it for minutes.
 * A 15s timeout + up to 3 attempts for GETs recovers from almost all of
 * these; mutations stay single-attempt so nothing is ever submitted twice.
 */
async function fetchWithRetry(url: string, init: RequestInit & { next?: { revalidate: number } }, attempts: number): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && i < attempts - 1) { await sleep(500 * (i + 1)); continue; }
      return res;
    } catch (e) {
      lastErr = e;
      if (i < attempts - 1) await sleep(500 * (i + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("fetch failed");
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  // Server: call the API directly (no CORS in Node). Browser: go through
  // the same-origin proxy (see BROWSER_API_BASE above).
  const base = typeof window === "undefined" ? API_BASE : BROWSER_API_BASE;
  const installationId = getInstallationId();
  const method = (init?.method ?? "GET").toUpperCase();
  const res = await fetchWithRetry(`${base}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...(installationId ? { "X-Installation-Id": installationId } : {}), ...(init?.headers || {}) },
    // Public reads are revalidated every 60s so the directory stays fresh.
    next: { revalidate: 60 },
  }, method === "GET" ? 3 : 1);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status} ${path}: ${text.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

// ---- Public (server-safe) ----
export const getProvinces = () => fetchJson<{ data: Province[] }>("/provinces").then((r) => r.data);
export const getCities = (provinceUuid: string) =>
  fetchJson<{ data: City[] }>(`/provinces/${provinceUuid}/cities`).then((r) => r.data);
export const getCategoriesTree = () =>
  fetchJson<{ data: Category[] }>("/business/categories/tree").then((r) => r.data);
export const getCategories = () =>
  fetchJson<Paged<Category>>("/business/categories").then((r) => r.data);
export async function getBusinesses(params: Record<string, string | number | undefined> = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  const r = await fetchJson<Paged<Business>>(`/businesses?${q.toString()}`);
  return r;
}
export const getBusiness = (uuid: string) =>
  fetchJson<{ data: Business }>(`/businesses/${uuid}?includePictures&includeCategories&includeWorkingHours&includeNearestCity&includeProvince`).then((r) => r.data);
export const getBusinessComments = (uuid: string, page = 1, perPage = 10) =>
  fetchJson<Paged<CommentItem>>(`/businesses/${uuid}/comments?page=${page}&perPage=${perPage}`);

// ---- Auth (client) ----
// Browser calls go through the same-origin Next.js proxy (/api/otar/*, see
// next.config.ts): the API's CORS policy allows only https://otarapp.ir,
// so direct browser calls from localhost (or any other domain) are blocked
// by the browser even though the API answers 200 — curl and Flutter work
// because neither enforces CORS.
const BROWSER_API_BASE = "/api/otar";
export interface Tokens { accessToken: string; refreshToken: string }
const TOKEN_KEY = "otar_tokens";
export function readTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  try { const raw = localStorage.getItem(TOKEN_KEY); return raw ? (JSON.parse(raw) as Tokens) : null; } catch { return null; }
}
export function saveTokens(t: Tokens) { localStorage.setItem(TOKEN_KEY, JSON.stringify(t)); }
export function clearTokens() { localStorage.removeItem(TOKEN_KEY); }

export async function apiClient<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const tokens = readTokens();
  const installationId = getInstallationId();
  const res = await fetch(`${BROWSER_API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(installationId ? { "X-Installation-Id": installationId } : {}),
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
      ...(init.headers || {}),
    },
  });
  if (res.status === 401 && retry && tokens?.refreshToken) {
    const r = await fetch(`${BROWSER_API_BASE}/auth/refresh`, {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (r.ok) {
      const j = await r.json();
      const next: Tokens = { accessToken: j.data?.accessToken ?? j.accessToken, refreshToken: j.data?.refreshToken ?? tokens.refreshToken };
      if (next.accessToken) { saveTokens(next); return apiClient<T>(path, init, false); }
    }
    clearTokens();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `خطا ${res.status}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  // Neshan reverse-geocode needs an API key (returns 480 without one).
  // NEXT_PUBLIC_NESHAN_API_KEY is optional; without it we fall back to OSM Nominatim.
  const key = process.env.NEXT_PUBLIC_NESHAN_API_KEY;
  try {
    if (key) {
      const r = await fetch(`https://api.neshan.org/v5/reverse?lat=${lat}&lng=${lng}`, { headers: { "Api-Key": key } });
      if (r.ok) { const j = await r.json(); return j.formatted_address ?? null; }
    }
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=fa`, { headers: { Accept: "application/json" } });
    if (r.ok) { const j = await r.json(); return j.display_name ?? null; }
  } catch { /* ignore */ }
  return null;
}
