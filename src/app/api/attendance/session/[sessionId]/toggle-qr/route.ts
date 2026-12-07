import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';

const toggleSchema = z.object({
  open: z.boolean(),
  rotateToken: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { sessionId } = await context.params;
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
      self_checkin_open: parsed.data.open,
      self_checkin_updated_by: staff.userId,
    };

    if (parsed.data.open) {
      updatePayload.self_checkin_opened_at = now;
    } else {
      updatePayload.self_checkin_closed_at = now;
    }

    if (parsed.data.rotateToken) {
      updatePayload.self_checkin_token = randomBytes(16).toString('hex');
    }

    const { data, error } = await supabase
      .from('activity_sessions')
      .update(updatePayload)
      .eq('id', sessionId)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Não foi possível atualizar o status do QR do encontro.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ session: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao alternar QR do encontro.' },
      { status: 500 }
    );
  }
}
