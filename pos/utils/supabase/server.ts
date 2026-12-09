import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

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

export async function createClient(): Promise<ReturnType<typeof createServerClient>> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey) {
    return new Proxy({} as ReturnType<typeof createServerClient>, {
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

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Ignored in Server Components
        }
      },
    },
  });
}
