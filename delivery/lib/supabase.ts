import { createClient, SupabaseClient } from '@supabase/supabase-js';

const OFFLINE_KEY = 'multani_supabase_offline_until';
let inMemoryOfflineUntil = 0;

function markSupabaseOffline(): void {
  const until = Date.now() + 60 * 1000;
  inMemoryOfflineUntil = until;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(OFFLINE_KEY, String(until));
    } catch {}
  }
}

export function isSupabaseEnabled(): boolean {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tbffdwtafgurqfcxrkup.supabase.co';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

  if (!supabaseUrl || !supabaseKey) return false;
  if (inMemoryOfflineUntil > Date.now()) return false;
  if (typeof window !== 'undefined') {
    try {
      const until = Number(sessionStorage.getItem(OFFLINE_KEY) || '0');
      if (until > Date.now()) return false;
    } catch {}
  }
  return true;
}

function createNoopQueryBuilder() {
  let singleMode = false;
  const builder: any = new Proxy(
    {},
    {
      get(_target, prop: string) {
        const result = {
          data: singleMode ? null : [],
          error: null,
          count: 0,
          status: 200,
          statusText: 'OK',
        };
        if (prop === 'then') {
          return (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
            Promise.resolve(result).then(resolve, reject);
        }
        if (prop === 'catch' || prop === 'finally') {
          return (fn: any) => Promise.resolve(result)[prop](fn);
        }
        if (prop === 'single' || prop === 'maybeSingle') {
          return () => {
            singleMode = true;
            return builder;
          };
        }
        return () => builder;
      },
    }
  );
  return builder;
}

function createNoopChannel() {
  const ch: any = {
    on: () => ch,
    subscribe: (cb?: (status: string) => void) => {
      if (typeof cb === 'function') setTimeout(() => cb('CLOSED'), 0);
      return ch;
    },
    unsubscribe: async () => 'ok',
    send: async () => 'ok',
    track: async () => 'ok',
    untrack: async () => 'ok',
  };
  return ch;
}

function createNoopSupabaseClient(): SupabaseClient {
  return new Proxy({} as SupabaseClient, {
    get(_target, prop: string) {
      if (prop === 'from') return () => createNoopQueryBuilder();
      if (prop === 'channel') return () => createNoopChannel();
      if (prop === 'removeChannel') return async () => 'ok';
      if (prop === 'removeAllChannels') return async () => [];
      if (prop === 'getChannels') return () => [];
      if (prop === 'rpc') {
        return async () => ({ data: null, error: null, count: 0, status: 200, statusText: 'OK' });
      }
      if (prop === 'auth') {
        return {
          getUser: async () => ({ data: { user: null }, error: null }),
          getSession: async () => ({ data: { session: null }, error: null }),
          updateUser: async () => ({ data: { user: null }, error: null }),
          signOut: async () => ({ error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        };
      }
      if (prop === 'storage') {
        return {
          from: () => ({
            upload: async () => ({ data: null, error: null }),
            getPublicUrl: () => ({ data: { publicUrl: '' } }),
          }),
        };
      }
      return undefined;
    },
  });
}

// -----------------------------------------------------------------------------
// Supabase Client Singleton (Prevents duplicate GoTrueClient instances across HMR)
// -----------------------------------------------------------------------------
export const getSupabase = (): SupabaseClient => {
  if (!isSupabaseEnabled()) {
    return createNoopSupabaseClient();
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tbffdwtafgurqfcxrkup.supabase.co';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

  if (typeof window === 'undefined') {
    return createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  const globalRef = globalThis as unknown as {
    __deliverySupabaseClient?: SupabaseClient;
  };

  if (!globalRef.__deliverySupabaseClient) {
    globalRef.__deliverySupabaseClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: false,
        storageKey: 'sb-delivery-auth-token',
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
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }

  return globalRef.__deliverySupabaseClient;
};
