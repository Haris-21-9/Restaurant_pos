import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tbffdwtafgurqfcxrkup.supabase.co';
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

function isSupabaseServerEnabled(): boolean {
  return Boolean(supabaseUrl && supabaseKey);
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

/**
 * Server-side Supabase client for Route Handlers and Server Actions
 */
export function getSupabaseServerClient(): SupabaseClient {
  if (!isSupabaseServerEnabled()) {
    return new Proxy({} as SupabaseClient, {
      get(_target, prop: string) {
        if (prop === 'from') return () => createNoopQueryBuilder();
        if (prop === 'rpc') {
          return async () => ({ data: null, error: null, count: 0, status: 200, statusText: 'OK' });
        }
        if (prop === 'auth') {
          return {
            getUser: async () => ({ data: { user: null }, error: null }),
            getSession: async () => ({ data: { session: null }, error: null }),
          };
        }
        return undefined;
      },
    });
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
