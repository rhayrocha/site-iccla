import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';

const upsertStaffSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  fullName: z.string().trim().min(3, 'Informe o nome do colaborador.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
  role: z.enum(['secretaria', 'portaria']),
});

export async function POST(request: Request) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff || staff.role !== 'secretaria') {
      return NextResponse.json({ error: 'Acesso restrito à secretaria.' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = upsertStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('admin_upsert_staff_member', {
      p_email: parsed.data.email,
      p_password: parsed.data.password,
      p_full_name: parsed.data.fullName,
      p_role: parsed.data.role,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ userId: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao salvar usuário da equipe.' },
      { status: 500 }
    );
  }
}
