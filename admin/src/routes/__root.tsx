import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { MetorShell } from "../components/metor/MetorShell";
import { Toaster } from "sonner";
import { SWRConfig } from "swr";
import { fetcher } from "../lib/fetcher";
import { useDynamicBranding } from "../hooks/useDynamicBranding";

function DynamicBrandingRunner() {
  useDynamicBranding();
  return null;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Admin dashboard" },
      { name: "description", content: "Restaurant administration dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;500;600;700;800;900&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=localStorage.getItem('website-theme-mode');var d=localStorage.getItem('metor-dark-mode');if(d==='true'||m==='Dark'){document.documentElement.classList.add('dark')}else if(d==='false'||m==='Light'){document.documentElement.classList.remove('dark')}else if(m==='System'&&window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}})()`,
          }}
        />
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // 1. Check URL query parameters or hash for auth_token transferred across ports
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const queryToken =
        urlParams.get("auth_token") ||
        urlParams.get("token") ||
        hashParams.get("auth_token") ||
        hashParams.get("token");

      // 2. Check document cookie (shared across localhost ports)
      let cookieToken: string | null = null;
      const cookieMatch = document.cookie.match(/(?:^|;\s*)auth_token=([^;]*)/);
      if (cookieMatch && cookieMatch[1]) {
        cookieToken = decodeURIComponent(cookieMatch[1]);
      }

      // 3. Check existing localStorage on Admin origin
      const localToken = localStorage.getItem("auth_token") || localStorage.getItem("token");

      const token = queryToken || cookieToken || localToken;

      if (!token) {
        const envLogin = (import.meta as any).env?.VITE_LOGIN_URL;
        const isVercel = window.location.hostname.endsWith(".vercel.app");
        const loginGatewayUrl =
          envLogin && (!isVercel || !envLogin.includes("localhost"))
            ? envLogin
            : isVercel
              ? "https://restaurant-login.vercel.app"
              : "http://localhost:3005";
        window.location.href = `${loginGatewayUrl}?redirect=${encodeURIComponent(window.location.origin)}`;
        return;
      }

      // Persist the token to Admin origin's localStorage
      localStorage.setItem("auth_token", token);
      localStorage.setItem("token", token);

      // Extract admin user profile from URL params or JWT token payload on login
      try {
        let payload: any = null;
        const parts = token.split(".");
        const tokenPart = parts[1];
        if (parts.length >= 2 && tokenPart) {
          const payloadStr = decodeURIComponent(
            atob(tokenPart.replace(/-/g, "+").replace(/_/g, "/"))
              .split("")
              .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
              .join("")
          );
          payload = JSON.parse(payloadStr);
        }

        const urlUserName = urlParams.get("user_name");
        const urlUserRole = urlParams.get("user_role");
        const urlUserEmail = urlParams.get("user_email");
        const urlUserAvatar = urlParams.get("user_avatar");

        const resolvedName = urlUserName || payload?.name || "";
        const resolvedRole = urlUserRole || payload?.role || "";
        const resolvedEmail = urlUserEmail || payload?.email || "";
        let resolvedAvatar = urlUserAvatar || payload?.avatar || payload?.avatarUrl || "";

        const rawStored = localStorage.getItem("website-admin-profile");
        let currentProfile: any = {};
        try {
          if (rawStored) currentProfile = JSON.parse(rawStored);
        } catch {}

        // Preserve previous saved data if admin already customized profile
        const activePhoto =
          currentProfile.avatarUrl && !currentProfile.avatarUrl.includes("images.unsplash.com")
            ? currentProfile.avatarUrl
            : resolvedAvatar && !resolvedAvatar.includes("images.unsplash.com")
              ? resolvedAvatar
              : "";

        const updatedProfile = {
          ...currentProfile,
          fullName: currentProfile.fullName || resolvedName || "Admin Administrator",
          role: currentProfile.role || resolvedRole || "Super Admin",
          email: currentProfile.email || resolvedEmail || "admin@pos.com",
          avatarUrl: activePhoto,
        };

        localStorage.setItem("website-admin-profile", JSON.stringify(updatedProfile));
        window.dispatchEvent(
          new CustomEvent("website-admin-profile-change", { detail: updatedProfile })
        );
      } catch (err) {
        // ignore JWT parse errors
      }

      // Clean the query params from URL without page reload
      if (queryToken || urlParams.has("user_name") || urlParams.has("user_role")) {
        urlParams.delete("auth_token");
        urlParams.delete("token");
        urlParams.delete("user_name");
        urlParams.delete("user_role");
        urlParams.delete("user_email");
        urlParams.delete("user_avatar");
        const cleanSearch = urlParams.toString();
        const cleanUrl =
          window.location.pathname + (cleanSearch ? `?${cleanSearch}` : "") + window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);
      }

      setIsAuthenticated(true);
    }
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-700 p-6">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-5 text-center shadow-sm">
          <p className="text-sm font-semibold">Admin Dashboard</p>
          <p className="mt-1 text-xs text-slate-500">Verifying session &amp; connecting to Login Gateway...</p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SWRConfig
        value={{
          fetcher,
          keepPreviousData: true,
          revalidateOnFocus: false,
          revalidateOnReconnect: false,
          dedupingInterval: 10000,
        }}
      >
        {/* Dynamic Global Branding Injector (DOM title & favicon override) */}
        <DynamicBrandingRunner />
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <MetorShell>
          <Outlet />
        </MetorShell>
        <Toaster richColors position="bottom-right" />
      </SWRConfig>
    </QueryClientProvider>
  );
}
