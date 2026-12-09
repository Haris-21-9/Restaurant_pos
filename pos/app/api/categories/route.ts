import { NextResponse } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
} from '@/lib/serverDb';

export async function GET() {
  // 1. Live categories from Supabase (where Admin creates recipe & dish categories)
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('id');
      if (!error && Array.isArray(data) && data.length > 0) {
        return NextResponse.json(data);
      }
    } catch {
      // Continue below
    }
  }

  // 2. Laravel categories if online
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/categories`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return NextResponse.json(data);
        }
      }
    } catch {
      // Continue below
    }
  }

  // 3. Return ONLY real categories from database - never mock or dummy
  return NextResponse.json([]);
}
