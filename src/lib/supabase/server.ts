import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { StaffRole } from '@/types/database';

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Ignore cookie mutation when called from read-only Server Components
          }
        },
      },
    }
  );
}

export interface AuthenticatedStaff {
  userId: string;
  email: string;
  fullName: string;
  role: StaffRole;
}

export async function getAuthenticatedStaff(): Promise<AuthenticatedStaff | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const rawRole = user.app_metadata?.role;
  if (rawRole !== 'secretaria' && rawRole !== 'portaria') {
    return null;
  }

  const { data: profile } = await supabase
    .from('staff_profiles')
    .select('full_name, role, is_active')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profile && !profile.is_active) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email || '',
    fullName:
      profile?.full_name ||
      (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '') ||
      user.email ||
      'Equipe ICCLA',
    role: rawRole,
  };
}
