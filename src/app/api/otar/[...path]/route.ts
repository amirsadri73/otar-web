import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const UPSTREAM = "https://api.otarapp.ir/api/v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Same-origin proxy for the Otar API.
//
// Why: the API's CORS policy allows ONLY https://otarapp.ir as Origin
// (verified 2026-12-05: a preflight from http://localhost:3000 returns
// 204 with no Access-Control-Allow-Origin, so the browser blocks the
// response even though the API answers 200). curl and the native Flutter
// app work because neither enforces CORS. The browser therefore never
// calls api.otarapp.ir directly — it calls /api/otar/* on this same
// origin, and this handler forwards the request server-side (Node fetch
// has no CORS), returning the upstream status/body untouched.
// A next.config.ts rewrite was tried first, but Next's internal proxy
// fails behind egress proxies; the Route Handler uses plain fetch.
//
// Resilience (2026-12-06): on the user's network, connections to the API
// intermittently get reset (ECONNRESET) or hang ~100s. Each attempt now
// has a 20s timeout; GETs are retried up to 3 times (idempotent), while
// mutations get a single attempt so a request is never submitted twice —
// they just fail fast with 502 instead of hanging for minutes.
async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = `${UPSTREAM}/${path.join("/")}${req.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept", "x-installation-id"]) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const body = hasBody ? await req.arrayBuffer() : undefined;
  const attempts = req.method === "GET" ? 3 : 1;

  let res: Response | null = null;
  for (let i = 0; i < attempts; i++) {
    try {
      res = await fetch(url, { method: req.method, headers, body, signal: AbortSignal.timeout(20000) });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && i < attempts - 1) { await sleep(500 * (i + 1)); continue; }
      break;
    } catch {
      res = null;
      if (i < attempts - 1) await sleep(500 * (i + 1));
    }
  }
  if (!res) return Response.json({ message: "خطای اتصال به سرور اتار" }, { status: 502 });
  const out = new Headers();
  const ct = res.headers.get("content-type");
  if (ct) out.set("content-type", ct);
  return new Response(await res.arrayBuffer(), { status: res.status, headers: out });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
