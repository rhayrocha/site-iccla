import { NextResponse } from 'next/server';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff || staff.role !== 'secretaria') {
      return NextResponse.json({ error: 'Acesso restrito à secretaria.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { error } = await supabase.from('activity_sessions').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao excluir encontro.' },
      { status: 500 }
    );
  }
}
