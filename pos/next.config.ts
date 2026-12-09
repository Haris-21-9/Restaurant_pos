import type { NextConfig } from "next";
import path from "path";

const envBackend =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.LARAVEL_API_BASE_URL?.replace(/\/api\/?$/, "");
const backendOrigin = (
  envBackend && (!process.env.VERCEL || !envBackend.includes("127.0.0.1"))
    ? envBackend
    : process.env.VERCEL
      ? "https://restaurant-backend-iota.vercel.app"
      : "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  experimental: {
    agentFeedback: true,
    turbopackFileSystemCacheForDev: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return {
      fallback: [
        {
          source: "/storage/:path*",
          destination: `${backendOrigin}/storage/:path*`,
        },
        {
          source: "/api/:path*",
          destination: `${backendOrigin}/api/:path*`,
        },
      ],
    };
  },
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
