import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/pos') || pathname === '/' || pathname.startsWith('/terminal')) {
    const role =
      request.cookies.get('pos_current_role')?.value?.toLowerCase() ||
      request.nextUrl.searchParams.get('user_role')?.toLowerCase();

    if (role) {
      if (role.includes('rider') || role.includes('delivery')) {
        const deliveryUrl = process.env.NEXT_PUBLIC_DELIVERY_URL || 'http://localhost:3002';
        return NextResponse.redirect(new URL('/delivery/terminal', deliveryUrl));
      }
      if (role.includes('kitchen') || role.includes('cook') || role.includes('chef')) {
        const kdsUrl = process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001';
        return NextResponse.redirect(new URL('/kitchen/kds', kdsUrl));
      }
    }
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next|api|storage|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|jfif|ico)$).*)',
  ],
};
