import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabasePublicConfig } from "./config";

// Server Componentでは書込不可。更新はproxyが行う。Actions / Route Handlerは明示的に書込を許可。
export async function createSupabaseServerClient(writable = false) {
  const { url, publishableKey } = getSupabasePublicConfig();
  const cookieStore = await cookies();
  return createServerClient<Database>(url, publishableKey, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => {
        if (!writable) return;
        for (const { name, value, options } of values) cookieStore.set(name, value, options);
      },
    },
  });
}
