import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NESHAN_API_BASE = "https://api.neshan.org/v5/reverse";
const NOMINATIM_API_BASE = "https://nominatim.openstreetmap.org/reverse";
const NESHAN_TIMEOUT_MS = 4000;
const NOMINATIM_TIMEOUT_MS = 6000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 300;

type Source = "neshan" | "nominatim";

interface CacheEntry { address: string; source: Source; at: number }

const cache = new Map<string, CacheEntry>();

function readCache(key: string): CacheEntry | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry;
}

function writeCache(key: string, address: string, source: Source) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { address, source, at: Date.now() });
}

async function fromNeshan(lat: number, lng: number): Promise<string | null> {
  const key = process.env.NESHAN_API_KEY;
  if (!key) return null;
  const url = `${NESHAN_API_BASE}?lat=${lat}&lng=${lng}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "Api-Key": key },
    signal: AbortSignal.timeout(NESHAN_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { formatted_address?: string } | null;
  const address = data?.formatted_address?.trim();
  return address || null;
}

async function fromNominatim(lat: number, lng: number): Promise<string | null> {
  const url = `${NOMINATIM_API_BASE}?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=fa`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "OtarWeb/1.0 (+https://otarapp.ir)" },
    signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { display_name?: string } | null;
  const address = data?.display_name?.trim();
  return address || null;
}

export async function GET(req: NextRequest) {
  const latParam = req.nextUrl.searchParams.get("lat");
  const lngParam = req.nextUrl.searchParams.get("lng");
  if (!latParam || !lngParam) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }
  const lat = Number(latParam);
  const lng = Number(lngParam);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }

  const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return NextResponse.json({ address: cached.address, source: cached.source });
  }

  try {
    const address = await fromNeshan(lat, lng);
    if (address) {
      writeCache(cacheKey, address, "neshan");
      return NextResponse.json({ address, source: "neshan" });
    }
  } catch {
  }

  try {
    const address = await fromNominatim(lat, lng);
    if (address) {
      writeCache(cacheKey, address, "nominatim");
      return NextResponse.json({ address, source: "nominatim" });
    }
  } catch {
  }

  return NextResponse.json({ address: null, source: null });
}
