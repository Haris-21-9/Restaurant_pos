import { createBrowserClient } from '@supabase/ssr';

const KNOWN_DEAD_HOSTS = ['tbffdwtafgurqfcxrkup.supabase.co'];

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

export function createClient(): ReturnType<typeof createBrowserClient> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey) {
    return new Proxy({} as ReturnType<typeof createBrowserClient>, {
      get(_target, prop: string) {
        if (prop === 'from') return () => createNoopQueryBuilder();
        if (prop === 'auth') {
          return {
            getUser: async () => ({ data: { user: null }, error: null }),
            getSession: async () => ({ data: { session: null }, error: null }),
            signOut: async () => ({ error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
          };
        }
        if (prop === 'removeChannel') return async () => 'ok';
        return () => ({ on: () => ({ subscribe: () => ({}) }) });
      },
    });
  }

  return createBrowserClient(supabaseUrl, supabaseKey);
}
