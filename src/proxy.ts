import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith('/painel')) {
    const isLoginPage = pathname === '/painel/login';
    const role = user?.app_metadata?.role;
    const isStaff = role === 'secretaria' || role === 'portaria';

    if (!user || !isStaff) {
      if (!isLoginPage) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = '/painel/login';
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
      }
      return supabaseResponse;
    }

    if (isLoginPage) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = role === 'secretaria' ? '/painel' : '/painel/portaria';
      targetUrl.search = '';
      return NextResponse.redirect(targetUrl);
    }

    // Strict RBAC: 'portaria' can ONLY access /painel/portaria
    if (role === 'portaria' && !pathname.startsWith('/painel/portaria')) {
      const portariaUrl = request.nextUrl.clone();
      portariaUrl.pathname = '/painel/portaria';
      portariaUrl.search = '';
      return NextResponse.redirect(portariaUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/painel/:path*'],
};
