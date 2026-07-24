import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Calling cookies() opts any page/layout that uses this into dynamic
// rendering, so it's safe to call at request time without worrying about
// build-time prerendering trying to reach Supabase.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component render — safe to ignore since
            // middleware already refreshes the session on every request.
          }
        },
      },
    }
  );
}
