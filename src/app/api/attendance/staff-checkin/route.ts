import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import { extractQrToken, registerParticipantAttendance } from '@/lib/attendance';
import type { ActivitySession, CheckinCard } from '@/types/database';

const staffCheckinSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('participant_qr'),
    sessionId: z.string().uuid(),
    qrInput: z.string().min(4, 'Código QR inválido.'),
  }),
  z.object({
    mode: z.literal('manual'),
    sessionId: z.string().uuid(),
    registrationId: z.string().uuid(),
  }),
]);

export async function POST(request: Request) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = staffCheckinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    // Uses the staff member's own authenticated session so Postgres RLS applies directly!
    const supabase = await createSupabaseServerClient();

    const { data: sessionData, error: sessionErr } = await supabase
      .from('activity_sessions')
      .select('*')
      .eq('id', parsed.data.sessionId)
      .maybeSingle();

    if (sessionErr || !sessionData) {
      return NextResponse.json({ error: 'Encontro não encontrado.' }, { status: 404 });
    }

    const session = sessionData as ActivitySession;
    let card: CheckinCard | null = null;

    if (parsed.data.mode === 'participant_qr') {
      const qrToken = extractQrToken(parsed.data.qrInput);
      // Match either by qr_token or by registration_code typed/pasted into the scanner box
      const { data: byQr } = await supabase
        .from('checkin_cards')
        .select('*')
        .eq('qr_token', qrToken)
        .maybeSingle();

      if (byQr) {
        card = byQr as CheckinCard;
      } else {
        const { data: byCode } = await supabase
          .from('checkin_cards')
          .select('*')
          .ilike('registration_code', parsed.data.qrInput.trim())
          .maybeSingle();
        card = (byCode as CheckinCard) || null;
      }

      if (!card) {
        return NextResponse.json(
          { error: 'QR Code não reconhecido. Verifique se o código pertence a uma inscrição válida.' },
          { status: 404 }
        );
      }
    } else {
      const { data: byRegId } = await supabase
        .from('checkin_cards')
        .select('*')
        .eq('registration_id', parsed.data.registrationId)
        .maybeSingle();

      card = (byRegId as CheckinCard) || null;
      if (!card) {
        return NextResponse.json({ error: 'Participante não encontrado.' }, { status: 404 });
      }
    }

    const result = await registerParticipantAttendance({
      supabase,
      sessionId: session.id,
      sessionActivityId: session.activity_id,
      card,
      method: parsed.data.mode,
      recordedByUserId: staff.userId,
      recordedByName: staff.fullName,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao registrar presença.' },
      { status: 400 }
    );
  }
}
