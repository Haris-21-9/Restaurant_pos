import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const env: Record<string, string | undefined> = {
  ...(typeof process !== "undefined" && process.env ? (process.env as Record<string, string | undefined>) : {}),
  ...(typeof import.meta !== "undefined" && (import.meta as any).env
    ? ((import.meta as any).env as Record<string, string | undefined>)
    : {}),
};

const supabaseUrl =
  env["VITE_SUPABASE_URL"] ||
  env["NEXT_PUBLIC_SUPABASE_URL"] ||
  "https://tbffdwtafgurqfcxrkup.supabase.co";

const supabaseKey =
  env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
  env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
  env["VITE_SUPABASE_ANON_KEY"] ||
  env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
  "sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc";

const OFFLINE_COOLDOWN_KEY = "multani_supabase_offline_until";
const COOLDOWN_MS = 60 * 1000;

let inMemoryOfflineUntil = 0;

export function markSupabaseOffline(): void {
  const until = Date.now() + COOLDOWN_MS;
  inMemoryOfflineUntil = until;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(OFFLINE_COOLDOWN_KEY, String(until));
    } catch {
      // ignore storage errors
    }
  }
}

export function isSupabaseEnabled(): boolean {
  if (!supabaseUrl || !supabaseKey) return false;
  if (inMemoryOfflineUntil > Date.now()) return false;
  if (typeof window !== "undefined") {
    try {
      const until = Number(sessionStorage.getItem(OFFLINE_COOLDOWN_KEY) || "0");
      if (until > Date.now()) return false;
    } catch {
      // ignore
    }
  }
  return true;
}

function createNoopQueryBuilder() {
  let singleMode = false;
  const builder: any = new Proxy(
    {},
    {
      get(_target, prop: string) {
        if (prop === "then") {
          return (resolve: (val: any) => void, reject?: (err: any) => void) =>
            Promise.resolve({
              data: singleMode ? null : [],
              error: null,
              count: 0,
              status: 200,
              statusText: "OK",
            }).then(resolve, reject);
        }
        if (prop === "catch" || prop === "finally") {
          return (fn: any) =>
            Promise.resolve({
              data: singleMode ? null : [],
              error: null,
              count: 0,
              status: 200,
              statusText: "OK",
            })[prop](fn);
        }
        if (prop === "single" || prop === "maybeSingle") {
          return () => {
            singleMode = true;
            return builder;
          };
        }
        return () => builder;
      },
    },
  );
  return builder;
}

function createNoopChannel() {
  const ch: any = {
    on: () => ch,
    subscribe: (cb?: (status: string) => void) => {
      if (typeof cb === "function") {
        setTimeout(() => cb("CLOSED"), 0);
      }
      return ch;
    },
    unsubscribe: async () => "ok",
    send: async () => "ok",
    track: async () => "ok",
    untrack: async () => "ok",
  };
  return ch;
}

let realClient: SupabaseClient | null = null;

function getRealClient(): SupabaseClient {
  if (!realClient) {
    realClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async (input, init) => {
          try {
            return await fetch(input, init);
          } catch (err) {
            markSupabaseOffline();
            throw err;
          }
        },
      },
    });
  }
  return realClient;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop: keyof SupabaseClient | string) {
    if (!isSupabaseEnabled()) {
      if (prop === "from") return () => createNoopQueryBuilder();
      if (prop === "channel") return () => createNoopChannel();
      if (prop === "removeChannel") return async () => "ok";
      if (prop === "removeAllChannels") return async () => [];
      if (prop === "getChannels") return () => [];
      if (prop === "rpc") {
        return async () => ({ data: null, error: null, count: 0, status: 200, statusText: "OK" });
      }
      if (prop === "auth") {
        return {
          getUser: async () => ({ data: { user: null }, error: null }),
          getSession: async () => ({ data: { session: null }, error: null }),
          signOut: async () => ({ error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        };
      }
      if (prop === "storage") {
        return {
          from: () => ({
            upload: async () => ({ data: null, error: null }),
            getPublicUrl: () => ({ data: { publicUrl: "" } }),
          }),
        };
      }
    }

    const client = getRealClient();
    const val = (client as any)[prop];
    return typeof val === "function" ? val.bind(client) : val;
  },
});

export default supabase;
