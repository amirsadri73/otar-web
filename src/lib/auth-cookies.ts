import type { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const ACCESS_COOKIE = "otar_access";
export const REFRESH_COOKIE = "otar_refresh";
const PERSIST_COOKIE = "otar_keep";

const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;

function baseOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
  };
}

export function isPersistent(req: NextRequest): boolean {
  return req.cookies.get(PERSIST_COOKIE)?.value === "1";
}

export function isSecureRequest(req: NextRequest): boolean {
  return req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export function setSessionCookies(
  res: NextResponse,
  tokens: { accessToken: string; refreshToken?: string | null },
  opts: { remember: boolean; secure: boolean },
) {
  const base = baseOptions(opts.secure);
  const cookieOpts = opts.remember ? { ...base, maxAge: REMEMBER_MAX_AGE } : base;
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, cookieOpts);
  if (tokens.refreshToken) res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, cookieOpts);
  res.cookies.set(PERSIST_COOKIE, opts.remember ? "1" : "0", cookieOpts);
}

export function clearSessionCookies(res: NextResponse, secure: boolean) {
  const base = baseOptions(secure);
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, PERSIST_COOKIE]) {
    res.cookies.set(name, "", { ...base, maxAge: 0 });
  }
}
