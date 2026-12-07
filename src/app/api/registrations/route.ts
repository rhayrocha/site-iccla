import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import { isValidCPF, onlyDigits } from '@/lib/utils';
import {
  ensurePaymentScheduleForRegistration,
  syncRegistrationWithAsaas,
} from '@/lib/registration-payments';
import type { Activity, PaymentMethod, Registration } from '@/types/database';

const createRegistrationSchema = z.object({
  activitySlug: z.string().min(1),
  fullName: z.string().trim().min(3, 'Informe seu nome completo.'),
  cpf: z.string().refine((val) => isValidCPF(val), 'Informe um CPF válido.'),
  email: z.string().trim().email('Informe um e-mail válido.'),
  phone: z
    .string()
    .refine((val) => onlyDigits(val).length >= 10, 'Informe um celular/WhatsApp com DDD.'),
  isIcclaMember: z.boolean(),
  congregation: z.enum(['jupiara', 'sapucai']).nullable().optional(),
  originChurch: z.string().trim().max(120).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  preferredPaymentMethod: z.enum(['PIX', 'BOLETO', 'CREDIT_CARD']),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createRegistrationSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || 'Dados inválidos no formulário.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const cpfDigits = onlyDigits(input.cpf);
    const phoneDigits = onlyDigits(input.phone);

    const supabase = await getInternalSupabaseClient();

    // 1. Fetch activity
    const { data: actData, error: actErr } = await supabase
      .from('activities')
      .select('*')
      .eq('slug', input.activitySlug)
      .eq('is_active', true)
      .maybeSingle();

    if (actErr || !actData) {
      return NextResponse.json({ error: 'Atividade não encontrada.' }, { status: 404 });
    }

    const activity = actData as Activity;
    if (!activity.accepting_registrations) {
      return NextResponse.json(
        { error: 'As inscrições para esta atividade estão encerradas no momento.' },
        { status: 400 }
      );
    }

    // 2. Check if active registration already exists for (activity_id, cohort_year, cpf_digits)
    const { data: existingRegData } = await supabase
      .from('registrations')
      .select('*')
      .eq('activity_id', activity.id)
      .eq('cohort_year', activity.cohort_year)
      .eq('cpf_digits', cpfDigits)
      .neq('status', 'cancelled')
      .maybeSingle();

    // 2b. If activity is restricted to selected participants, verify CPF allowlist before creating a new registration
    if (activity.requires_cpf_allowlist && !existingRegData) {
      const { data: allowedRow } = await supabase
        .from('activity_allowed_cpfs')
        .select('id')
        .eq('activity_id', activity.id)
        .eq('cohort_year', activity.cohort_year)
        .eq('cpf_digits', cpfDigits)
        .maybeSingle();

      if (!allowedRow) {
        return NextResponse.json(
          {
            error: `A inscrição em ${activity.short_title} (Turma ${activity.cohort_year}) é exclusiva para participantes selecionados. Este CPF não está liberado no momento — caso tenha sido convidado(a), entre em contato com a secretaria da ICCLA.`,
          },
          { status: 403 }
        );
      }
    }

    let registration: Registration;
    let reusedExisting = false;

    if (existingRegData) {
      reusedExisting = true;
      const { data: updatedReg, error: updateErr } = await supabase
        .from('registrations')
        .update({
          full_name: input.fullName,
          email: input.email.toLowerCase(),
          phone: phoneDigits,
          is_iccla_member: input.isIcclaMember,
          congregation: input.isIcclaMember ? input.congregation || 'jupiara' : null,
          origin_church: !input.isIcclaMember ? input.originChurch || null : null,
          notes: input.notes || existingRegData.notes,
          preferred_payment_method: input.preferredPaymentMethod as PaymentMethod,
        })
        .eq('id', existingRegData.id)
        .select('*')
        .single();

      if (updateErr || !updatedReg) {
        throw new Error(updateErr?.message || 'Não foi possível atualizar a inscrição existente.');
      }
      registration = updatedReg as Registration;
    } else {
      const { data: createdReg, error: insertErr } = await supabase
        .from('registrations')
        .insert({
          registration_code: '',
          activity_id: activity.id,
          cohort_year: activity.cohort_year,
          full_name: input.fullName,
          cpf_digits: cpfDigits,
          email: input.email.toLowerCase(),
          phone: phoneDigits,
          is_iccla_member: input.isIcclaMember,
          congregation: input.isIcclaMember ? input.congregation || 'jupiara' : null,
          origin_church: !input.isIcclaMember ? input.originChurch || null : null,
          notes: input.notes || null,
          preferred_payment_method: input.preferredPaymentMethod as PaymentMethod,
          status: 'pending_payment',
          financial_status: 'pending',
        })
        .select('*')
        .single();

      if (insertErr || !createdReg) {
        throw new Error(insertErr?.message || 'Erro ao salvar sua inscrição.');
      }
      registration = createdReg as Registration;
    }

    // 3. Ensure deterministic payment rows exist (zero duplicates)
    const payments = await ensurePaymentScheduleForRegistration(supabase, registration, activity);

    // 4. Sync with Asaas if ASAAS_API_KEY is configured; preserve inscription even if Asaas errors transiently
    let gatewayConfigured = false;
    let gatewayWarning: string | undefined;

    try {
      const syncRes = await syncRegistrationWithAsaas({
        supabase,
        registration,
        activity,
        payments,
        requestedBillingType: input.preferredPaymentMethod,
      });
      gatewayConfigured = syncRes.gatewayConfigured;
      gatewayWarning = syncRes.gatewayWarning;
    } catch (gwErr) {
      gatewayConfigured = true;
      gatewayWarning =
        gwErr instanceof Error
          ? `Sua inscrição foi salva, mas houve uma instabilidade ao comunicar com o Asaas: ${gwErr.message}. Você pode tentar gerar a cobrança novamente na página da inscrição.`
          : 'Sua inscrição foi salva. Tente gerar a cobrança novamente na próxima tela.';
    }

    return NextResponse.json({
      publicToken: registration.public_token,
      registrationCode: registration.registration_code,
      reusedExisting,
      gatewayConfigured,
      gatewayWarning,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar inscrição.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
