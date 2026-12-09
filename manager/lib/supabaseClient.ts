import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tbffdwtafgurqfcxrkup.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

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
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (inMemoryOfflineUntil > Date.now()) return false;
  if (typeof window !== 'undefined') {
    try {
      const until = Number(sessionStorage.getItem(OFFLINE_KEY) || '0');
      if (until > Date.now()) return false;
    } catch {}
  }
  return true;
}

export const isSupabaseConfigured = isSupabaseEnabled();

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
  };
  return ch;
}

let realClient: SupabaseClient | null = null;

function getRealClient(): SupabaseClient {
  if (!realClient) {
    realClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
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
        timeout: 8000,
      },
    });
  }
  return realClient;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop: string) {
    if (!isSupabaseEnabled()) {
      if (prop === 'from') return () => createNoopQueryBuilder();
      if (prop === 'channel') return () => createNoopChannel();
      if (prop === 'removeChannel') return async () => 'ok';
      if (prop === 'removeAllChannels') return async () => [];
      if (prop === 'rpc') {
        return async () => ({ data: null, error: null, count: 0, status: 200, statusText: 'OK' });
      }
      if (prop === 'auth') {
        return {
          getUser: async () => ({ data: { user: null }, error: null }),
          getSession: async () => ({ data: { session: null }, error: null }),
          signOut: async () => ({ error: null }),
        };
      }
    }
    const client = getRealClient();
    const val = (client as any)[prop];
    return typeof val === 'function' ? val.bind(client) : val;
  },
});

function createSafeRealtimeSubscription(channelName: string, table: string, onEvent: (payload: unknown) => void) {
  if (!isSupabaseEnabled() || typeof window === 'undefined') {
    return { unsubscribe: () => {} };
  }

  try {
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
        onEvent(payload);
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Gracefully handled - polling fallback maintains live data synchronization
        }
      });

    return {
      unsubscribe: () => {
        try {
          supabase.removeChannel(channel);
        } catch {
          // Ignore teardown errors
        }
      },
    };
  } catch {
    return { unsubscribe: () => {} };
  }
}

export function subscribeToOrders(onUpdate: (payload: unknown) => void) {
  return createSafeRealtimeSubscription(`orders_manager_${Date.now()}`, 'orders', onUpdate);
}

export function subscribeToInventory(onInventoryUpdate: (payload: unknown) => void) {
  return createSafeRealtimeSubscription(
    `inventory_manager_${Date.now()}`,
    'inventories',
    onInventoryUpdate
  );
}

export function subscribeToEmployees(onUpdate: (payload: unknown) => void) {
  return createSafeRealtimeSubscription(`employees_manager_${Date.now()}`, 'employees', onUpdate);
}

export function subscribeToNotifications(onNotification: (payload: unknown) => void) {
  return createSafeRealtimeSubscription(
    `notifications_manager_${Date.now()}`,
    'notifications',
    onNotification
  );
}

export function subscribeToTodos(onTodoChange: (payload: unknown) => void) {
  return createSafeRealtimeSubscription(
    `terminal_todos_manager_${Date.now()}`,
    'terminal_todos',
    onTodoChange
  );
}
