import { createClient } from "./client";

export async function updateSession() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { user };
}
