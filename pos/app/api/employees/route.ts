import { NextResponse } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
} from '@/lib/serverDb';
import { FALLBACK_EMPLOYEES } from '@/lib/fetcher';

export async function GET() {
  // 1. If Laravel server is running, forward to it
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/employees`, {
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

  // 2. Try Supabase employees table if configured
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*');
      if (!error && data && data.length > 0) {
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  // 3. Fallback to synchronized employee roster
  return NextResponse.json(FALLBACK_EMPLOYEES);
}
