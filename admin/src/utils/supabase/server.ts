import type { CookieOptions } from "@supabase/ssr";
import { supabase } from "@/lib/supabase";

export function createClient(_customCookies?: {
  getAll: () => { name: string; value: string }[];
  setAll: (cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) => void;
}) {
  return supabase;
}
