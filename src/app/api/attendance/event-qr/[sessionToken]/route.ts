import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import { registerParticipantAttendance } from '@/lib/attendance';
import { onlyDigits } from '@/lib/utils';
import type { Activity, ActivitySession, Registration } from '@/types/database';

const eventQrSubmitSchema = z.object({
  cpf: z.string().min(11, 'Informe seu CPF.'),
  identifier: z
    .string()
    .trim()
    .min(3, 'Informe seu número de inscrição ou e-mail cadastrado.'),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionToken: string }> }
) {
  try {
    const { sessionToken } = await context.params;
    const supabase = await getInternalSupabaseClient();

    const { data: sessionData } = await supabase
      .from('activity_sessions')
      .select('*')
      .eq('self_checkin_token', sessionToken)
      .maybeSingle();

    if (!sessionData) {
      return NextResponse.json(
        { error: 'QR Code de encontro inválido ou expirado.' },
        { status: 404 }
      );
    }

    const session = sessionData as ActivitySession;
    const { data: actData } = await supabase
      .from('activities')
      .select('id, title, short_title, slug')
      .eq('id', session.activity_id)
      .single();

    return NextResponse.json({
      session: {
        id: session.id,
        title: session.title,
        session_date: session.session_date,
        starts_at: session.starts_at,
        ends_at: session.ends_at,
        location: session.location,
        self_checkin_open: session.self_checkin_open,
      },
      activity: actData as Pick<Activity, 'id' | 'title' | 'short_title' | 'slug'>,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao consultar encontro.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionToken: string }> }
) {
  try {
    const { sessionToken } = await context.params;
    const body = await request.json();
    const parsed = eventQrSubmitSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const supabase = await getInternalSupabaseClient();

    const { data: sessionData } = await supabase
      .from('activity_sessions')
      .select('*')
      .eq('self_checkin_token', sessionToken)
      .maybeSingle();

    if (!sessionData) {
      return NextResponse.json(
        { error: 'QR Code do encontro inválido ou expirado.' },
        { status: 404 }
      );
    }

    const session = sessionData as ActivitySession;
    if (!session.self_checkin_open) {
      return NextResponse.json(
        {
          error:
            'O registro de presença por QR Code para este encontro está encerrado no momento. Procure a equipe da portaria.',
        },
        { status: 403 }
      );
    }

    const cpfDigits = onlyDigits(parsed.data.cpf);
    const identifier = parsed.data.identifier.trim();
    const isEmail = identifier.includes('@');

    let regQuery = supabase
      .from('registrations')
      .select('*')
      .eq('activity_id', session.activity_id)
      .eq('cohort_year', session.cohort_year)
      .eq('cpf_digits', cpfDigits)
      .neq('status', 'cancelled');

    if (isEmail) {
      regQuery = regQuery.ilike('email', identifier.toLowerCase());
    } else {
      regQuery = regQuery.ilike('registration_code', identifier.toUpperCase());
    }

    const { data: regData } = await regQuery.maybeSingle();

    if (!regData) {
      return NextResponse.json(
        {
          error:
            'Inscrição não encontrada para esta atividade. Confira seu CPF e seu número de inscrição ou e-mail cadastrado.',
        },
        { status: 404 }
      );
    }

    const reg = regData as Registration;

    const result = await registerParticipantAttendance({
      supabase,
      sessionId: session.id,
      sessionActivityId: session.activity_id,
      card: {
        registration_id: reg.id,
        activity_id: reg.activity_id,
        registration_code: reg.registration_code,
        participant_name: reg.full_name,
        is_iccla_member: reg.is_iccla_member,
        congregation: reg.congregation,
        registration_status: reg.status,
        payment_confirmed: reg.financial_status === 'paid' || reg.financial_status === 'partial',
      },
      method: 'event_qr',
      recordedByUserId: null,
      recordedByName: null,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao registrar presença.' },
      { status: 400 }
    );
  }
}
