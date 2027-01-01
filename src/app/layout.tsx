import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { AuthProvider, ThemeProvider } from "@/components/providers";
import PushProvider from "@/components/PushProvider";
import { LangProvider } from "@/lib/i18n";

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
        >{`(function(){try{var m=localStorage.getItem('otar_theme')||'system';var d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';var l=localStorage.getItem('otar_lang')==='en'?'en':'fa';document.documentElement.lang=l;document.documentElement.dir=l==='en'?'ltr':'rtl';}catch(e){}})();`}</Script>
      </head>
      <body>
        <ThemeProvider>
          <LangProvider>
            <AuthProvider>
              <PushProvider>
                <AppShell>{children}</AppShell>
              </PushProvider>
            </AuthProvider>
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
