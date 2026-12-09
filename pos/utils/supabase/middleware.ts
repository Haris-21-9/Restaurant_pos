import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const KNOWN_DEAD_HOSTS = ['tbffdwtafgurqfcxrkup.supabase.co'];

export async function updateSession(request: NextRequest) {
  // 1. Fast-path: Never intercept WebSockets or internal Next.js routes
  if (
    request.headers.get('upgrade') === 'websocket' ||
    request.nextUrl.pathname.startsWith('/_next')
  ) {
    return NextResponse.next();
  }

  const supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  // 2. Fast-path: Only make remote auth.getUser() calls if a Supabase cookie exists
  const allCookies = request.cookies.getAll();
  const hasSupabaseCookie = allCookies.some(
    (c) => c.name.startsWith('sb-') || c.name.includes('supabase')
  );

  if (!hasSupabaseCookie) {
    return supabaseResponse;
  }

  let responseWithCookies = supabaseResponse;
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        responseWithCookies = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          responseWithCookies.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    await Promise.race([
      supabase.auth.getUser(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Auth check timeout')), 1200)),
    ]).catch(() => {});
  } catch {
    // Fail-open for local dev resilience
  }

  return responseWithCookies;
}
