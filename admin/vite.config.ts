// Increase EventEmitter listener limit to prevent warning on repeated HMR reloads
if (typeof process !== "undefined" && typeof process.setMaxListeners === "function") {
  process.setMaxListeners(50);
}

// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig as defineLovableConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin, PluginOption } from "vite";

const filterTsConfigPaths = (plugins: PluginOption[]): PluginOption[] => {
  return plugins
    .filter((plugin) => {
      if (!plugin) return false;
      if (Array.isArray(plugin)) return true;
      return (
        (plugin as Plugin).name !== "vite-tsconfig-paths" &&
        (plugin as Plugin).name !== "vite-plugin-tsconfig-paths"
      );
    })
    .map((plugin) =>
      Array.isArray(plugin) ? filterTsConfigPaths(plugin as PluginOption[]) : plugin
    );
};

const baseConfig = defineLovableConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

export default async (env: Parameters<typeof baseConfig>[0]) => {
  const config = await baseConfig(env);
  return {
    ...config,
    plugins: config.plugins ? filterTsConfigPaths(config.plugins) : [],
    resolve: {
      ...config.resolve,
      tsconfigPaths: true,
    },
  };
};
