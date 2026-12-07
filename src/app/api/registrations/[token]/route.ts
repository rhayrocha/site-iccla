import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import { isAsaasConfigured } from '@/lib/asaas';
import { maskCPF } from '@/lib/utils';
import type { Activity, ActivitySession, AttendanceRecord, PaymentRecord, Registration } from '@/types/database';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const supabase = await getInternalSupabaseClient();

    const { data: regData, error: regErr } = await supabase
      .from('registrations')
      .select('*')
      .eq('public_token', token)
      .maybeSingle();

    if (regErr || !regData) {
      return NextResponse.json({ error: 'Inscrição não encontrada.' }, { status: 404 });
    }

    const registration = regData as Registration;

    const [
      { data: actData },
      { data: sessionsData },
      { data: paymentsData },
      { data: attendanceData },
    ] = await Promise.all([
      supabase.from('activities').select('*').eq('id', registration.activity_id).single(),
      supabase
        .from('activity_sessions')
        .select('*')
        .eq('activity_id', registration.activity_id)
        .eq('cohort_year', registration.cohort_year)
        .order('session_date', { ascending: true })
        .order('starts_at', { ascending: true }),
      supabase
        .from('payments')
        .select('*')
        .eq('registration_id', registration.id)
        .order('charge_kind', { ascending: true })
        .order('installment_number', { ascending: true }),
      supabase
        .from('attendance_records')
        .select('*')
        .eq('registration_id', registration.id)
        .order('checked_in_at', { ascending: true }),
    ]);

    const qrPayload = `ICCLAQR:${registration.qr_token}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 360,
      margin: 2,
      color: {
        dark: '#1f2b45',
        light: '#ffffff',
      },
    });

    return NextResponse.json({
      gatewayConfigured: isAsaasConfigured(),
      registration: {
        id: registration.id,
        registration_code: registration.registration_code,
        public_token: registration.public_token,
        full_name: registration.full_name,
        cpf_masked: maskCPF(registration.cpf_digits),
        email: registration.email,
        is_iccla_member: registration.is_iccla_member,
        congregation: registration.congregation,
        origin_church: registration.origin_church,
        preferred_payment_method: registration.preferred_payment_method,
        status: registration.status,
        financial_status: registration.financial_status,
        cohort_year: registration.cohort_year,
        created_at: registration.created_at,
      },
      qrPayload,
      qrDataUrl,
      activity: actData as Activity,
      sessions: ((sessionsData || []) as ActivitySession[]).map((s) => ({
        id: s.id,
        sequence_number: s.sequence_number,
        title: s.title,
        session_date: s.session_date,
        starts_at: s.starts_at,
        ends_at: s.ends_at,
        location: s.location,
        notes: s.notes,
      })),
      payments: ((paymentsData || []) as PaymentRecord[]).map((p) => ({
        id: p.id,
        charge_kind: p.charge_kind,
        installment_number: p.installment_number,
        total_installments: p.total_installments,
        description: p.description,
        amount_cents: p.amount_cents,
        due_date: p.due_date,
        billing_type: p.billing_type,
        status: p.status,
        invoice_url: p.invoice_url,
        bank_slip_url: p.bank_slip_url,
        boleto_digitable_line: p.boleto_digitable_line,
        pix_qr_code_base64: p.pix_qr_code_base64,
        pix_copy_paste: p.pix_copy_paste,
        pix_expiration_date: p.pix_expiration_date,
        paid_at: p.paid_at,
      })),
      attendance: (attendanceData || []) as AttendanceRecord[],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao carregar inscrição.' },
      { status: 500 }
    );
  }
}
