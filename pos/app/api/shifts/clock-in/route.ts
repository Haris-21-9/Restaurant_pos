import { NextRequest, NextResponse } from 'next/server';
import { checkLaravelOnline, getLaravelApiBase } from '@/lib/serverDb';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));

  if (await checkLaravelOnline()) {
    try {
      const authHeader = request.headers.get('authorization') || '';
      const res = await fetch(`${getLaravelApiBase()}/shifts/clock-in`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  const shift = {
    id: `shift-${Date.now()}`,
    employee_id: body.employee_id || 1,
    clock_in: new Date().toISOString(),
    status: 'active',
  };

  return NextResponse.json(shift);
}
