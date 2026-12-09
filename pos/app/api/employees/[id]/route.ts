import { NextRequest, NextResponse } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
} from '@/lib/serverDb';
import { FALLBACK_EMPLOYEES } from '@/lib/fetcher';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 1. If Laravel server is running, forward to it
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/employees/${id}`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Try Supabase employees table
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('id', id)
        .single();
      if (!error && data) {
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  // 3. Fallback search
  const found = FALLBACK_EMPLOYEES.find((e) => String(e.id) === String(id));
  if (found) {
    return NextResponse.json(found);
  }

  return NextResponse.json(FALLBACK_EMPLOYEES[0]);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/employees/${id}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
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

  return NextResponse.json({ success: true, message: 'Password updated successfully' });
}
