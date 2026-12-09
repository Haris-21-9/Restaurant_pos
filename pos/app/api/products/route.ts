import { NextResponse } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
} from '@/lib/serverDb';

export async function GET() {
  // 1. Fetch live products from Supabase (where Admin Product Management directly saves dishes and recipes)
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(*), inventory:inventories(*)')
        .order('id', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        // Resolve categories if relationship join was missed
        const missingCatIds = data.filter((p: any) => !p.category && p.category_id).map((p: any) => p.category_id);
        if (missingCatIds.length > 0) {
          const { data: catList } = await supabase.from('categories').select('*');
          const catMap = new Map((catList || []).map((c: any) => [c.id, c]));
          for (const p of data) {
            if (!p.category && p.category_id && catMap.has(p.category_id)) {
              p.category = catMap.get(p.category_id);
            }
          }
        }
        return NextResponse.json(data);
      }

      // Plain fallback query on products table
      const { data: fallbackData, error: fbError } = await supabase
        .from('products')
        .select('*')
        .order('id', { ascending: false });

      if (!fbError && Array.isArray(fallbackData) && fallbackData.length > 0) {
        const { data: catList } = await supabase.from('categories').select('*');
        const catMap = new Map((catList || []).map((c: any) => [c.id, c]));
        for (const p of fallbackData) {
          if (!p.category && p.category_id && catMap.has(p.category_id)) {
            p.category = catMap.get(p.category_id);
          }
        }
        return NextResponse.json(fallbackData);
      }
    } catch (err) {
      console.warn('Supabase products fetch warning:', err);
    }
  }

  // 2. If Laravel backend API is online, fetch from it
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/products`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const laravelData = await res.json();
        if (Array.isArray(laravelData)) {
          return NextResponse.json(laravelData);
        }
      }
    } catch {
      // Continue below
    }
  }

  // 3. Return ONLY real products from Admin Product Management (never dummy or mock data)
  return NextResponse.json([]);
}
