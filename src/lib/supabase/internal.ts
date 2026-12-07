import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedExpiresAt = 0;

/**
 * Server-only Supabase client authenticated as the dedicated `internal_server` role.
 * Never exposed to the browser. Used strictly inside Next.js Route Handlers & Server Components
 * for validated public registration creation, Asaas webhook updates, and event QR check-ins.
 */
export async function getInternalSupabaseClient(): Promise<SupabaseClient> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const email = process.env.SUPABASE_INTERNAL_EMAIL;
  const password = process.env.SUPABASE_INTERNAL_PASSWORD;

  if (!url || !key || !email || !password) {
    throw new Error(
      'Configuração interna do Supabase ausente no servidor (SUPABASE_INTERNAL_EMAIL / SUPABASE_INTERNAL_PASSWORD).'
    );
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedClient && cachedExpiresAt - nowSec > 120) {
    return cachedClient;
  }

  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    throw new Error(`Falha na autenticação interna com o banco de dados: ${error?.message || 'sem sessão'}`);
  }

  cachedClient = client;
  cachedExpiresAt = data.session.expires_at ?? nowSec + 3000;
  return client;
}
