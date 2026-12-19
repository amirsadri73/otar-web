"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiClient, clearTokens, ProfileData, readTokens } from "@/lib/api";

interface AuthCtx {
  profile: ProfileData | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}
const Ctx = createContext<AuthCtx>({ profile: null, loading: true, refreshProfile: async () => {}, logout: () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshProfile = useCallback(async () => {
    if (!readTokens()) { setProfile(null); setLoading(false); return; }
    try {
      const r = await apiClient<{ data: ProfileData }>("/profile");
      const d = (r.data ?? (r as unknown as ProfileData)) as ProfileData;
      // API field names (verified from the Flutter bundle parsers
      // 2026-12-12): profilePicturePath, firstName/lastName, birthday.
      if (d) {
        d.avatar = (d.profilePicturePath as string) ?? d.avatar ?? null;
        d.firstname = d.firstname ?? d.firstName;
        d.lastname = d.lastname ?? d.lastName;
        d.birthDate = d.birthDate ?? (d.birthday as string) ?? null;
      }
      setProfile(d);
    } catch { setProfile(null); }
    setLoading(false);
  }, []);
  useEffect(() => { refreshProfile(); }, [refreshProfile]);
  const logout = useCallback(() => {
    apiClient("/auth/logout", { method: "POST" }).catch(() => {});
    clearTokens(); setProfile(null); window.location.href = "/";
  }, []);
  return <Ctx.Provider value={{ profile, loading, refreshProfile, logout }}>{children}</Ctx.Provider>;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const saved = localStorage.getItem("otar_theme") || "system";
    const apply = () => {
      const mode = localStorage.getItem("otar_theme") || "system";
      const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
    return () => window.matchMedia("(prefers-color-scheme: dark)").removeEventListener("change", apply);
  }, []);
  return <>{children}</>;
}
export function setTheme(mode: "system" | "light" | "dark") {
  localStorage.setItem("otar_theme", mode);
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
export function getTheme(): string {
  if (typeof window === "undefined") return "system";
  return localStorage.getItem("otar_theme") || "system";
}
