import React, { useEffect, useState } from "react";

interface AppProps {
  children?: React.ReactNode;
}

export const App: React.FC<AppProps> = ({ children }) => {
  const [authorized, setAuthorized] = useState<boolean>(false);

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
        const loginUrl =
          envLogin && (!isVercel || !envLogin.includes("localhost"))
            ? envLogin
            : isVercel
              ? "https://restaurant-login.vercel.app"
              : "http://localhost:3005";
        window.location.href = `${loginUrl}?redirect=${encodeURIComponent(window.location.origin)}`;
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
        // ignore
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

      setAuthorized(true);
    }
  }, []);

  if (!authorized) {
    return null;
  }

  return <>{children}</>;
};

export default App;
