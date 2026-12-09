import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // If visiting /manager/terminal directly without console param, redirect straight to Manager Dashboard (/)
  if (pathname === '/manager/terminal') {
    const isConsoleMode =
      request.nextUrl.searchParams.get('console') === 'true' ||
      request.nextUrl.searchParams.get('view') === 'console';

    if (!isConsoleMode) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = '/';
      return NextResponse.redirect(dashboardUrl);
    }
  }

  // Only protect manager terminal routes
  if (pathname.startsWith('/manager') || pathname.startsWith('/sales-dashboard') || pathname.startsWith('/staff-shifts')) {
    const token =
      request.cookies.get('auth_token')?.value ||
      request.cookies.get('token')?.value;

    const role =
      request.cookies.get('pos_current_role')?.value?.toLowerCase() ||
      request.nextUrl.searchParams.get('user_role')?.toLowerCase();

    // If role is explicitly unauthorized (cashier, kitchen, delivery/rider), redirect to their terminal
    if (role) {
      if (role.includes('rider') || role.includes('delivery')) {
        const deliveryUrl = process.env.NEXT_PUBLIC_DELIVERY_URL || 'http://localhost:3002';
        return NextResponse.redirect(new URL('/delivery/terminal', deliveryUrl));
      }
      if (role.includes('kitchen') || role.includes('cook') || role.includes('chef')) {
        const kdsUrl = process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001';
        return NextResponse.redirect(new URL('/kitchen/kds', kdsUrl));
      }
      if (role.includes('cashier')) {
        const posUrl = process.env.NEXT_PUBLIC_POS_URL || 'http://localhost:3000';
        return NextResponse.redirect(new URL('/pos/terminal', posUrl));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/manager/:path*', '/sales-dashboard/:path*', '/staff-shifts/:path*'],
};

