import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  isPersistent,
  isSecureRequest,
  setSessionCookies,
} from "@/lib/auth-cookies";

export const dynamic = "force-dynamic";

const UPSTREAM = "https://api.otarapp.ir/api/v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Tokens = { accessToken: string; refreshToken?: string };

const TOKEN_ROUTES = new Set(["auth/login", "auth/login/mobile", "auth/login/verify", "auth/signup/verify"]);

function tokensFromJson(json: unknown): Tokens | null {
  if (!json || typeof json !== "object") return null;
  const root = json as Record<string, unknown>;
  const data = (root.data && typeof root.data === "object" ? root.data : root) as Record<string, unknown>;
  const nested = (data.tokens && typeof data.tokens === "object" ? data.tokens : {}) as Record<string, unknown>;
  const access = data.accessToken ?? root.accessToken ?? nested.accessToken;
  const refresh = data.refreshToken ?? root.refreshToken ?? nested.refreshToken;
  if (typeof access !== "string" || !access) return null;
  return { accessToken: access, refreshToken: typeof refresh === "string" && refresh ? refresh : undefined };
}

function stripTokens(json: unknown): unknown {
  const strip = (o: unknown) => {
    if (o && typeof o === "object") {
      const r = o as Record<string, unknown>;
      delete r.accessToken;
      delete r.refreshToken;
      delete r.tokens;
    }
  };
  if (json && typeof json === "object") {
    strip(json);
    strip((json as Record<string, unknown>).data);
  }
  return json;
}

const inflight = new Map<string, Promise<{ tokens: Tokens | null; rejected: boolean }>>();

function refreshSession(refreshToken: string, installationId: string | null) {
  const existing = inflight.get(refreshToken);
  if (existing) return existing;
  const task = (async () => {
    try {
      const res = await fetch(`${UPSTREAM}/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(installationId ? { "X-Installation-Id": installationId } : {}),
        },
        body: JSON.stringify({ refreshToken }),
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      if (!res.ok) return { tokens: null, rejected: res.status < 500 };
      const json = await res.json().catch(() => null);
      return { tokens: tokensFromJson(json), rejected: false };
    } catch {
      return { tokens: null, rejected: false };
    } finally {
      inflight.delete(refreshToken);
    }
  })();
  inflight.set(refreshToken, task);
  return task;
}

async function callUpstream(url: string, method: string, headers: Headers, body: ArrayBuffer | undefined) {
  const attempts = method === "GET" || method === "HEAD" ? 3 : 1;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(20000), cache: "no-store" });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && i < attempts - 1) {
        await sleep(500 * (i + 1));
        continue;
      }
      return res;
    } catch {
      if (i < attempts - 1) await sleep(500 * (i + 1));
    }
  }
  return null;
}

function passThrough(res: Response, extra?: (out: NextResponse) => void) {
  const headers = new Headers();
  const ct = res.headers.get("content-type");
  if (ct) headers.set("content-type", ct);
  headers.set("cache-control", "no-store");
  return res.arrayBuffer().then((buf) => {
    const out = new NextResponse(buf, { status: res.status, headers });
    extra?.(out);
    return out;
  });
}

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const route = path.join("/").toLowerCase();
  const isLogout = route === "auth/logout";
  const isRefreshRoute = route === "auth/refresh";
  const isTokenRoute = TOKEN_ROUTES.has(route);
  const secure = isSecureRequest(req);

  const upstreamUrl = `${UPSTREAM}/${path.join("/")}${req.nextUrl.search}`;
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const body = hasBody ? await req.arrayBuffer() : undefined;

  const installationId = req.headers.get("x-installation-id");
  const headers = new Headers();
  for (const name of ["content-type", "accept"]) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  if (installationId) headers.set("x-installation-id", installationId);

  const access = req.cookies.get(ACCESS_COOKIE)?.value ?? null;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value ?? null;
  const remember = isPersistent(req);
  if (access && !isTokenRoute && !isRefreshRoute) headers.set("authorization", `Bearer ${access}`);

  let res = await callUpstream(upstreamUrl, req.method, headers, body);
  if (!res) {
    const out = NextResponse.json({ message: "خطای اتصال به سرور اتار" }, { status: 502 });
    if (isLogout) clearSessionCookies(out, secure);
    return out;
  }

  if (isTokenRoute) {
    if (!res.ok) return passThrough(res);
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    const tokens = tokensFromJson(json);
    if (!tokens) {
      const out = new NextResponse(text, {
        status: res.status,
        headers: {
          "content-type": res.headers.get("content-type") ?? "application/json",
          "cache-control": "no-store",
        },
      });
      return out;
    }
    const out = NextResponse.json(stripTokens(json), { status: res.status, headers: { "cache-control": "no-store" } });
    setSessionCookies(out, tokens, { remember: req.headers.get("x-otar-remember") === "1", secure });
    return out;
  }

  let newTokens: Tokens | null = null;
  let expire = false;

  if (res.status === 401 && refresh && !isRefreshRoute) {
    const { tokens, rejected } = await refreshSession(refresh, installationId);
    if (tokens) {
      newTokens = tokens;
      headers.set("authorization", `Bearer ${tokens.accessToken}`);
      const retried = await callUpstream(upstreamUrl, req.method, headers, body);
      if (retried) res = retried;
    } else if (rejected && access) {
      expire = true;
    }
  }

  return passThrough(res, (out) => {
    if (newTokens) setSessionCookies(out, newTokens, { remember, secure });
    if (expire || isLogout) clearSessionCookies(out, secure);
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
