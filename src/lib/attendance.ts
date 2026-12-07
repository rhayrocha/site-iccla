import type { SupabaseClient } from '@supabase/supabase-js';
import type { AttendanceMethod, AttendanceRecord, CheckinCard } from '@/types/database';

export interface CheckinResult {
  outcome: 'confirmed' | 'already_registered';
  record: AttendanceRecord;
  participant: {
    registration_id: string;
    registration_code: string;
    participant_name: string;
    is_iccla_member: boolean;
    congregation: 'jupiara' | 'sapucai' | null;
    payment_confirmed: boolean;
  };
}

export function extractQrToken(rawInput: string): string {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return '';
  if (trimmed.toUpperCase().startsWith('ICCLAQR:')) {
    return trimmed.slice('ICCLAQR:'.length).trim().toLowerCase();
  }
  return trimmed.toLowerCase();
}

export async function registerParticipantAttendance(params: {
  supabase: SupabaseClient;
  sessionId: string;
  sessionActivityId: string;
  card: Pick<
    CheckinCard,
    | 'registration_id'
    | 'activity_id'
    | 'registration_code'
    | 'participant_name'
    | 'is_iccla_member'
    | 'congregation'
    | 'registration_status'
    | 'payment_confirmed'
  >;
  method: AttendanceMethod;
  recordedByUserId?: string | null;
  recordedByName?: string | null;
}): Promise<CheckinResult> {
  const { supabase, sessionId, sessionActivityId, card, method } = params;

  if (card.registration_status === 'cancelled') {
    throw new Error('Esta inscrição encontra-se cancelada.');
  }

  if (card.activity_id !== sessionActivityId) {
    throw new Error(
      `A inscrição ${card.registration_code} pertence a outra atividade e não a este encontro.`
    );
  }

  const participantInfo = {
    registration_id: card.registration_id,
    registration_code: card.registration_code,
    participant_name: card.participant_name,
    is_iccla_member: card.is_iccla_member,
    congregation: card.congregation,
    payment_confirmed: card.payment_confirmed,
  };

  const { data: inserted, error: insertErr } = await supabase
    .from('attendance_records')
    .insert({
      session_id: sessionId,
      registration_id: card.registration_id,
      activity_id: sessionActivityId,
      method,
      recorded_by: params.recordedByUserId ?? null,
      recorded_by_name: params.recordedByName ?? null,
    })
    .select('*')
    .maybeSingle();

  if (insertErr) {
    // Postgres unique_violation (23505) on (session_id, registration_id)
    if (insertErr.code === '23505') {
      const { data: existing, error: fetchErr } = await supabase
        .from('attendance_records')
        .select('*')
        .eq('session_id', sessionId)
        .eq('registration_id', card.registration_id)
        .single();

      if (fetchErr || !existing) {
        throw new Error('Presença já registrada anteriormente para este encontro.');
      }

      return {
        outcome: 'already_registered',
        record: existing as AttendanceRecord,
        participant: participantInfo,
      };
    }

    throw new Error(insertErr.message || 'Erro ao registrar presença.');
  }

  if (!inserted) {
    throw new Error('Não foi possível confirmar o registro de presença.');
  }

  return {
    outcome: 'confirmed',
    record: inserted as AttendanceRecord,
    participant: participantInfo,
  };
}
