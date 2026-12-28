import { NextResponse } from "next/server";

const LOGO_URL = "https://trustseal.enamad.ir/logo.aspx?id=8600927&Code=51mD1kvpJ4UogPJ70HeDQEamqh7xTRV0";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 8000;

let cache: { data: ArrayBuffer; type: string; at: number } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return new NextResponse(cache.data, {
      headers: { "Content-Type": cache.type, "Cache-Control": "public, max-age=86400" },
    });
  }
  try {
    const res = await fetch(LOGO_URL, {
      headers: {
        Referer: "https://otarapp.ir/",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    const type = res.headers.get("content-type") || "";
    if (res.ok && type.startsWith("image/")) {
      const data = await res.arrayBuffer();
      cache = { data, type, at: Date.now() };
      return new NextResponse(data, {
        headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" },
      });
    }
  } catch {
  }
  return NextResponse.json({ error: "unavailable" }, { status: 502 });
}
