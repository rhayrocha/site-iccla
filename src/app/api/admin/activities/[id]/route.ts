import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import {
  ensurePaymentScheduleForRegistration,
  syncRegistrationWithAsaas,
} from '@/lib/registration-payments';
import type { Activity, Registration } from '@/types/database';

const updateActivitySchema = z.object({
  cohort_year: z.number().int().min(2025).max(2040),
  schedule_summary: z.string().trim().min(3),
  amount_cents: z.number().int().min(0),
  due_days_after_registration: z.number().int().min(0).max(90),
  first_due_date: z.string().nullable(),
  monthly_due_day: z.number().int().min(1).max(28).nullable(),
  accepting_registrations: z.boolean(),
  requires_cpf_allowlist: z.boolean().optional(),
  material_fee_enabled: z.boolean(),
  material_fee_label: z.string().trim().min(2),
  material_fee_cents: z.number().int().min(0).nullable(),
  material_fee_due_date: z.string().nullable(),
  material_fee_note: z.string().nullable(),
  generateMaterialForExisting: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff || staff.role !== 'secretaria') {
      return NextResponse.json({ error: 'Acesso restrito à secretaria.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.material_fee_enabled && (!d.material_fee_cents || d.material_fee_cents <= 0)) {
      return NextResponse.json(
        { error: 'Informe um valor maior que zero para ativar a cobrança da apostila.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: updatedAct, error } = await supabase
      .from('activities')
      .update({
        cohort_year: d.cohort_year,
        schedule_summary: d.schedule_summary,
        amount_cents: d.amount_cents,
        due_days_after_registration: d.due_days_after_registration,
        first_due_date: d.first_due_date || null,
        monthly_due_day: d.monthly_due_day,
        accepting_registrations: d.accepting_registrations,
        ...(typeof d.requires_cpf_allowlist === 'boolean'
          ? { requires_cpf_allowlist: d.requires_cpf_allowlist }
          : {}),
        material_fee_enabled: d.material_fee_enabled,
        material_fee_label: d.material_fee_label,
        material_fee_cents: d.material_fee_cents,
        material_fee_due_date: d.material_fee_due_date || null,
        material_fee_note: d.material_fee_note || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updatedAct) {
      return NextResponse.json(
        { error: error?.message || 'Erro ao salvar configurações da atividade.' },
        { status: 400 }
      );
    }

    let generatedCount = 0;
    if (
      d.generateMaterialForExisting &&
      d.material_fee_enabled &&
      d.material_fee_cents &&
      d.material_fee_cents > 0
    ) {
      const activity = updatedAct as Activity;
      const { data: regs } = await supabase
        .from('registrations')
        .select('*')
        .eq('activity_id', activity.id)
        .eq('cohort_year', activity.cohort_year)
        .neq('status', 'cancelled');

      for (const reg of (regs || []) as Registration[]) {
        const payments = await ensurePaymentScheduleForRegistration(supabase, reg, activity);
        const matPayment = payments.find((p) => p.charge_kind === 'material');
        if (matPayment) {
          generatedCount += 1;
          try {
            await syncRegistrationWithAsaas({
              supabase,
              registration: reg,
              activity,
              payments,
              targetPaymentId: matPayment.id,
            });
          } catch {
            // Keep DB charge row even if Asaas key is not set yet
          }
        }
      }
    }

    return NextResponse.json({
      activity: updatedAct,
      generatedCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao atualizar atividade.' },
      { status: 500 }
    );
  }
}
