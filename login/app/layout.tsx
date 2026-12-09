import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BrandingProvider } from "@/components/BrandingProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const backendUrl =
    process.env.BACKEND_SETTINGS_API || "http://127.0.0.1:8000/api/settings";

  try {
    const res = await fetch(backendUrl, {
      headers: { Accept: "application/json", Connection: "close" },
      next: { revalidate: 10 },
    });
    if (res.ok) {
      const settings = await res.json();
      const appName = settings.app_name || settings.restaurant_name || "";
      const loginBrand = (settings.login_brand_name as string)?.trim() || appName;
      const title = loginBrand || appName || "Staff Login";

      let faviconUrl = "/logo.svg";
      const rawFav = settings.app_favicon || settings.app_logo;
      if (rawFav && typeof rawFav === "string") {
        if (rawFav.includes("/storage/")) {
          faviconUrl = rawFav.substring(rawFav.indexOf("/storage/"));
        } else {
          faviconUrl = rawFav;
        }
      }

      return {
        title,
        description: `${appName || title} Authentication`,
        icons: {
          icon: faviconUrl,
          shortcut: faviconUrl,
          apple: faviconUrl,
        },
      };
    }
  } catch (_) {}

  return {
    title: "Login",
    description: "Authentication Terminal",
    icons: {
      icon: "/logo.svg",
      shortcut: "/logo.svg",
      apple: "/logo.svg",
    },
  };
}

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
      <body
        className="min-h-full flex flex-col bg-[#f4f5f7]"
        suppressHydrationWarning
      >
        <BrandingProvider>
          {children}
        </BrandingProvider>
      </body>
    </html>
  );
}