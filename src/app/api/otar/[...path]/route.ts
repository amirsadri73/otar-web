import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const UPSTREAM = "https://api.otarapp.ir/api/v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
