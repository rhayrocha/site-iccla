import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity, ActivitySession, AttendanceRecord, CheckinCard } from '@/types/database';

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { sessionId } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: sessionData, error: sessionErr } = await supabase
      .from('activity_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (sessionErr || !sessionData) {
      return NextResponse.json({ error: 'Encontro não encontrado.' }, { status: 404 });
    }

    const session = sessionData as ActivitySession;

    const [{ data: actData }, { data: cardsData }, { data: attendanceData }] = await Promise.all([
      supabase.from('activities').select('*').eq('id', session.activity_id).single(),
      supabase
        .from('checkin_cards')
        .select('*')
        .eq('activity_id', session.activity_id)
        .eq('cohort_year', session.cohort_year)
        .neq('registration_status', 'cancelled')
        .order('participant_name', { ascending: true }),
      supabase
        .from('attendance_records')
        .select('*')
        .eq('session_id', session.id)
        .order('checked_in_at', { ascending: false }),
    ]);

    const origin = new URL(request.url).origin;
    const eventCheckinUrl = `${origin}/presenca/encontro/${session.self_checkin_token}`;
    const eventQrDataUrl = await QRCode.toDataURL(eventCheckinUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#1f2b45',
        light: '#ffffff',
      },
    });

    return NextResponse.json({
      session,
      activity: actData as Activity,
      participants: (cardsData || []) as CheckinCard[],
      attendance: (attendanceData || []) as AttendanceRecord[],
      eventCheckinUrl,
      eventQrDataUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao carregar dados do encontro.' },
      { status: 500 }
    );
  }
}
