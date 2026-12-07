import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import {
  ensurePaymentScheduleForRegistration,
  refreshSinglePaymentStatusFromAsaas,
  syncRegistrationWithAsaas,
} from '@/lib/registration-payments';
import type { Activity, PaymentMethod, PaymentRecord, Registration } from '@/types/database';

const payActionSchema = z.object({
  action: z.enum(['sync_or_switch', 'check_status']).default('sync_or_switch'),
  paymentId: z.string().uuid().optional(),
  billingType: z.enum(['PIX', 'BOLETO', 'CREDIT_CARD']).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const body = await request.json();
    const parsed = payActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
    }

    const supabase = await getInternalSupabaseClient();

    const { data: regData } = await supabase
      .from('registrations')
      .select('*')
      .eq('public_token', token)
      .maybeSingle();

    if (!regData) {
      return NextResponse.json({ error: 'Inscrição não encontrada.' }, { status: 404 });
    }

    const registration = regData as Registration;
    if (registration.status === 'cancelled') {
      return NextResponse.json({ error: 'Esta inscrição está cancelada.' }, { status: 400 });
    }

    const { data: actData } = await supabase
      .from('activities')
      .select('*')
      .eq('id', registration.activity_id)
      .single();

    const activity = actData as Activity;
    const payments = await ensurePaymentScheduleForRegistration(supabase, registration, activity);

    if (parsed.data.action === 'check_status') {
      const target = parsed.data.paymentId
        ? payments.find((p) => p.id === parsed.data.paymentId)
        : payments.find((p) => p.asaas_payment_id && p.status !== 'paid') || payments[0];

      if (target && target.asaas_payment_id) {
        await refreshSinglePaymentStatusFromAsaas(supabase, target as PaymentRecord);
      }
      return NextResponse.json({ ok: true });
    }

    const syncRes = await syncRegistrationWithAsaas({
      supabase,
      registration,
      activity,
      payments,
      targetPaymentId: parsed.data.paymentId,
      requestedBillingType: parsed.data.billingType as PaymentMethod | undefined,
    });

    return NextResponse.json({
      ok: true,
      gatewayConfigured: syncRes.gatewayConfigured,
      gatewayWarning: syncRes.gatewayWarning,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao atualizar cobrança no Asaas.' },
      { status: 500 }
    );
  }
}
