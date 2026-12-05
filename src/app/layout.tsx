import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { AuthProvider, ThemeProvider } from "@/components/providers";

export const viewport: Viewport = { themeColor: "#7C3AED" };

export const metadata: Metadata = {
  title: "اپ اتار | اپلیکیشن معرفی کسب و کار",
  description: "Business Directory — easily find your desired business. The best businesses in your hands.",
  openGraph: { title: "Otar App | Business Directory App", description: "Business Directory — easily find your desired business.", url: "https://otarapp.ir/", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <Script
          id="otar-theme-init"
          strategy="beforeInteractive"
        >{`(function(){try{var m=localStorage.getItem('otar_theme')||'system';var d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`}</Script>
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
