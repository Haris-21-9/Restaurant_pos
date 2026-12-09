import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { BrandingProvider } from "@/components/BrandingProvider";
import { AuthGuard } from "@/components/AuthGuard";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Opt out of Next.js instant-navigation segment validation across the root tree
export const instant = false;

export const metadata: Metadata = {
  title: 'Restaurant',
  description: "Modern Restaurant Point of Sale & Kitchen Management Terminal - SanPOS Design",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          id="pos-theme-init"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('pos_theme');
                if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                  document.documentElement.setAttribute('data-theme', 'dark');
                } else {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.setAttribute('data-theme', 'light');
                }

                const style = document.createElement('style');
                style.textContent = 'nextjs-portal, [data-nextjs-dev-tools-button], [data-nextjs-dev-indicator], #nextjs-dev-tools { display: none !important; opacity: 0 !important; pointer-events: none !important; visibility: hidden !important; }';
                document.head.appendChild(style);

                // Immediate Dynamic Brand Favicon Sync before page render
                try {
                  const raw = localStorage.getItem('pos_restaurant_settings');
                  let fav = '';
                  if (raw) {
                    const p = JSON.parse(raw);
                    fav = p.favicon_url || p.logo_url || p.logo;
                  }
                  if (!fav) fav = localStorage.getItem('website-brand-favicon') || localStorage.getItem('website-brand-logo');
                  if (fav) {
                    const existing = document.querySelectorAll("link[rel*='icon'], link[rel='apple-touch-icon'], link[rel='shortcut icon']");
                    if (existing.length > 0) { existing.forEach(function(e) { e.href = fav; }); }
                  }
                } catch (_) {}

                // Immediate Security Pre-Check: redirect to Login Gateway if no token (except on /login)
                try {
                  const isLoginPath = window.location.pathname === '/login' || window.location.pathname.indexOf('/login') === 0;
                  if (!isLoginPath) {
                    const urlP = new URLSearchParams(window.location.search);
                    const qToken = urlP.get('auth_token') || urlP.get('token');
                    if (qToken) {
                      localStorage.setItem('auth_token', qToken);
                      localStorage.setItem('token', qToken);
                    }
                    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
                    if (!token) {
                      var envLogin = ${JSON.stringify(process.env.NEXT_PUBLIC_LOGIN_URL || process.env.NEXT_PUBLIC_LOGIN_GATEWAY_URL || '')};
                      var targetLogin = envLogin && (!window.location.hostname.endsWith('.vercel.app') || !envLogin.includes('localhost'))
                        ? envLogin
                        : (window.location.hostname.endsWith('.vercel.app') ? 'https://restaurant-login.vercel.app' : 'http://localhost:3005');
                      window.location.href = targetLogin + '?redirect=' + encodeURIComponent(window.location.origin);
                    }
                  }
                } catch (_) {}
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="h-full w-full bg-[#f7f8fa] text-slate-900 overflow-hidden font-sans select-none antialiased"
      >
        <Toaster
          position="bottom-right"
          theme="dark"
          gap={12}
          offset={20}
          visibleToasts={5}
          toastOptions={{
            style: {
              background: 'transparent',
              border: 'none',
              boxShadow: 'none',
              padding: 0,
            },
            className: 'font-sans',
          }}
        />
        <Suspense fallback={null}>
          <BrandingProvider>
            <AuthGuard>
              {children}
            </AuthGuard>
          </BrandingProvider>
        </Suspense>
      </body>
    </html>
  );
}