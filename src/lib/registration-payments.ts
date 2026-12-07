import type { SupabaseClient } from '@supabase/supabase-js';
import type { Activity, PaymentMethod, PaymentRecord, Registration } from '@/types/database';
import {
  addDaysISO,
  buildMonthlyDueDate,
  onlyDigits,
  toISODateSP,
} from '@/lib/utils';
import {
  createOrReuseAsaasSubscription,
  createOrUpdateAsaasSinglePayment,
  enrichAsaasPaymentDetails,
  fetchAsaasPaymentById,
  findOrCreateAsaasCustomer,
  isAsaasConfigured,
  mapAsaasStatusToInternal,
  type AsaasPayment,
} from '@/lib/asaas';

export function computeInitialFirstDueDate(activity: Activity): string {
  const todayISO = toISODateSP();
  if (activity.billing_mode === 'monthly') {
    if (activity.first_due_date && activity.first_due_date >= todayISO) {
      return activity.first_due_date;
    }
    return addDaysISO(new Date(), Math.max(1, activity.due_days_after_registration));
  }

  // One-time payment
  const offsetDue = addDaysISO(new Date(), Math.max(0, activity.due_days_after_registration));
  if (activity.first_due_date && activity.first_due_date >= todayISO) {
    // Use whichever comes first between due_days_after_registration and configured max first_due_date,
    // or if first_due_date is configured as the standard due date, cap at first_due_date when later than today
    return offsetDue <= activity.first_due_date ? offsetDue : activity.first_due_date;
  }
  return offsetDue;
}

/**
 * Ensures deterministic payment rows exist in `public.payments` for a registration.
 * Uses `UNIQUE (idempotency_key)` so calling multiple times never creates duplicate charges.
 */
export async function ensurePaymentScheduleForRegistration(
  supabase: SupabaseClient,
  registration: Registration,
  activity: Activity
): Promise<PaymentRecord[]> {
  const firstDueDate = computeInitialFirstDueDate(activity);
  const desiredRows: Array<{
    registration_id: string;
    activity_id: string;
    idempotency_key: string;
    charge_kind: 'enrollment' | 'monthly' | 'material';
    installment_number: number;
    total_installments: number;
    description: string;
    amount_cents: number;
    due_date: string;
    billing_type: PaymentMethod;
    status: 'pending' | 'scheduled';
  }> = [];

  if (activity.billing_mode === 'one_time') {
    desiredRows.push({
      registration_id: registration.id,
      activity_id: activity.id,
      idempotency_key: `reg:${registration.id}:enrollment:1`,
      charge_kind: 'enrollment',
      installment_number: 1,
      total_installments: 1,
      description: `Inscrição ${activity.short_title} (Turma ${registration.cohort_year}) — ${registration.registration_code}`,
      amount_cents: activity.amount_cents,
      due_date: firstDueDate,
      billing_type: registration.preferred_payment_method,
      status: 'pending',
    });
  } else {
    const count = Math.max(1, activity.installments_count || 12);
    for (let i = 1; i <= count; i++) {
      const dueDate =
        i === 1
          ? firstDueDate
          : buildMonthlyDueDate(firstDueDate, i - 1, activity.monthly_due_day);
      desiredRows.push({
        registration_id: registration.id,
        activity_id: activity.id,
        idempotency_key: `reg:${registration.id}:monthly:${i}`,
        charge_kind: 'monthly',
        installment_number: i,
        total_installments: count,
        description: `${activity.short_title} (${registration.cohort_year}) — Mensalidade ${i}/${count} (${registration.registration_code})`,
        amount_cents: activity.amount_cents,
        due_date: dueDate,
        billing_type: registration.preferred_payment_method,
        status: i === 1 ? 'pending' : 'scheduled',
      });
    }
  }

  // Material / Apostila fee: ONLY created when enabled by Secretaria with a defined value!
  if (
    activity.material_fee_enabled &&
    activity.material_fee_cents &&
    activity.material_fee_cents > 0
  ) {
    const matDue =
      activity.material_fee_due_date && activity.material_fee_due_date >= toISODateSP()
        ? activity.material_fee_due_date
        : addDaysISO(new Date(), 5);

    desiredRows.push({
      registration_id: registration.id,
      activity_id: activity.id,
      idempotency_key: `reg:${registration.id}:material:1`,
      charge_kind: 'material',
      installment_number: 1,
      total_installments: 1,
      description: `${activity.material_fee_label} — ${activity.short_title} (${registration.registration_code})`,
      amount_cents: activity.material_fee_cents,
      due_date: matDue,
      billing_type: registration.preferred_payment_method,
      status: 'pending',
    });
  }

  // Upsert ignoring existing idempotency_keys so paid/linked charges are never overwritten
  await supabase.from('payments').upsert(desiredRows, {
    onConflict: 'idempotency_key',
    ignoreDuplicates: true,
  });

  const { data: allPayments, error } = await supabase
    .from('payments')
    .select('*')
    .eq('registration_id', registration.id)
    .order('charge_kind', { ascending: true })
    .order('installment_number', { ascending: true });

  if (error) {
    throw new Error(`Erro ao carregar cobranças da inscrição: ${error.message}`);
  }

  return (allPayments || []) as PaymentRecord[];
}

export async function recalculateRegistrationFinancialStatus(
  supabase: SupabaseClient,
  registrationId: string
): Promise<void> {
  const { data: payments } = await supabase
    .from('payments')
    .select('status, charge_kind')
    .eq('registration_id', registrationId)
    .neq('status', 'cancelled');

  const list = payments || [];
  if (list.length === 0) return;

  const paidCount = list.filter((p) => p.status === 'paid').length;
  const overdueCount = list.filter((p) => p.status === 'overdue').length;
  const refundedCount = list.filter((p) => p.status === 'refunded').length;

  let financialStatus: Registration['financial_status'] = 'pending';
  let regStatus: Registration['status'] = 'pending_payment';

  if (paidCount === list.length) {
    financialStatus = 'paid';
    regStatus = 'active';
  } else if (overdueCount > 0) {
    financialStatus = 'overdue';
    regStatus = paidCount > 0 ? 'active' : 'pending_payment';
  } else if (paidCount > 0) {
    financialStatus = 'partial';
    regStatus = 'active';
  } else if (refundedCount === list.length) {
    financialStatus = 'refunded';
    regStatus = 'pending_payment';
  }

  await supabase
    .from('registrations')
    .update({
      financial_status: financialStatus,
      status: regStatus,
    })
    .eq('id', registrationId)
    .neq('status', 'cancelled');
}

/**
 * Synchronizes a registration's active charge(s) with Asaas when ASAAS_API_KEY is configured.
 * Reuses existing Asaas customer, subscription, and payment IDs to guarantee zero duplicate charges.
 */
export async function syncRegistrationWithAsaas(params: {
  supabase: SupabaseClient;
  registration: Registration;
  activity: Activity;
  payments: PaymentRecord[];
  targetPaymentId?: string;
  requestedBillingType?: PaymentMethod;
}): Promise<{ gatewayConfigured: boolean; gatewayWarning?: string }> {
  if (!isAsaasConfigured()) {
    return {
      gatewayConfigured: false,
      gatewayWarning:
        'Integração Asaas aguardando configuração da chave ASAAS_API_KEY no servidor. Sua inscrição e seu QR Code já foram gerados e preservados.',
    };
  }

  const { supabase, registration, activity } = params;
  const billingType = params.requestedBillingType || registration.preferred_payment_method;

  const customerId = await findOrCreateAsaasCustomer({
    name: registration.full_name,
    cpfDigits: registration.cpf_digits,
    email: registration.email,
    phone: registration.phone,
    externalReference: registration.id,
    existingCustomerId: registration.asaas_customer_id,
  });

  if (customerId !== registration.asaas_customer_id || billingType !== registration.preferred_payment_method) {
    await supabase
      .from('registrations')
      .update({
        asaas_customer_id: customerId,
        preferred_payment_method: billingType,
      })
      .eq('id', registration.id);
  }

  // If a specific individual payment row is being retried/switched (e.g., enrollment, material fee, or an already-created installment)
  if (params.targetPaymentId) {
    const targetRow = params.payments.find((p) => p.id === params.targetPaymentId);
    if (!targetRow) {
      throw new Error('Cobrança selecionada não pertence a esta inscrição.');
    }
    if (targetRow.status === 'paid') {
      return { gatewayConfigured: true };
    }

    const enriched = await createOrUpdateAsaasSinglePayment({
      customerId,
      billingType,
      amountCents: targetRow.amount_cents,
      dueDate: targetRow.due_date,
      description: targetRow.description,
      externalReference: targetRow.id,
      existingAsaasPaymentId: targetRow.asaas_payment_id,
    });

    await applyAsaasChargeToPaymentRow(supabase, targetRow.id, enriched.payment, {
      pixQr: enriched.pixQr,
      boletoDigitableLine: enriched.boletoDigitableLine,
    });
    await recalculateRegistrationFinancialStatus(supabase, registration.id);
    return { gatewayConfigured: true };
  }

  // Default registration sync flow:
  // 1) One-time activity (ECCLA) -> single payment
  if (activity.billing_mode === 'one_time') {
    const mainCharge = params.payments.find((p) => p.charge_kind === 'enrollment');
    if (mainCharge && mainCharge.status !== 'paid') {
      const enriched = await createOrUpdateAsaasSinglePayment({
        customerId,
        billingType,
        amountCents: mainCharge.amount_cents,
        dueDate: mainCharge.due_date,
        description: mainCharge.description,
        externalReference: mainCharge.id,
        existingAsaasPaymentId: mainCharge.asaas_payment_id,
      });

      await applyAsaasChargeToPaymentRow(supabase, mainCharge.id, enriched.payment, {
        pixQr: enriched.pixQr,
        boletoDigitableLine: enriched.boletoDigitableLine,
      });
    }
  } else {
    // 2) Monthly activity (Seminário de Líderes) -> Asaas Subscription (12 cycles)
    const monthlyRows = params.payments
      .filter((p) => p.charge_kind === 'monthly')
      .sort((a, b) => a.installment_number - b.installment_number);

    const firstRow = monthlyRows[0];
    if (firstRow) {
      const { subscription, payments: subPayments } = await createOrReuseAsaasSubscription({
        customerId,
        billingType,
        amountCents: activity.amount_cents,
        nextDueDate: firstRow.due_date,
        maxPayments: monthlyRows.length,
        description: `${activity.title} (Turma ${registration.cohort_year}) — ${registration.registration_code}`,
        externalReference: registration.id,
        existingSubscriptionId: registration.asaas_subscription_id,
      });

      await supabase
        .from('registrations')
        .update({ asaas_subscription_id: subscription.id })
        .eq('id', registration.id);

      // Link generated Asaas subscription payments cleanly to installment rows 1..N
      for (let idx = 0; idx < subPayments.length && idx < monthlyRows.length; idx++) {
        const asaasPay = subPayments[idx];
        const row = monthlyRows[idx];
        const details =
          idx === 0 ? await enrichAsaasPaymentDetails(asaasPay) : { payment: asaasPay };

        await applyAsaasChargeToPaymentRow(
          supabase,
          row.id,
          details.payment,
          {
            pixQr: details.pixQr,
            boletoDigitableLine: details.boletoDigitableLine,
          },
          subscription.id
        );
      }
    }
  }

  // 3) Material fee (if active & unpaid) -> separate single Asaas payment
  const materialRow = params.payments.find((p) => p.charge_kind === 'material');
  if (materialRow && materialRow.status !== 'paid') {
    const enrichedMat = await createOrUpdateAsaasSinglePayment({
      customerId,
      billingType,
      amountCents: materialRow.amount_cents,
      dueDate: materialRow.due_date,
      description: materialRow.description,
      externalReference: materialRow.id,
      existingAsaasPaymentId: materialRow.asaas_payment_id,
    });

    await applyAsaasChargeToPaymentRow(supabase, materialRow.id, enrichedMat.payment, {
      pixQr: enrichedMat.pixQr,
      boletoDigitableLine: enrichedMat.boletoDigitableLine,
    });
  }

  await recalculateRegistrationFinancialStatus(supabase, registration.id);
  return { gatewayConfigured: true };
}

async function applyAsaasChargeToPaymentRow(
  supabase: SupabaseClient,
  paymentRowId: string,
  asaasPayment: AsaasPayment,
  extras?: {
    pixQr?: { encodedImage: string; payload: string; expirationDate: string } | null;
    boletoDigitableLine?: string | null;
  },
  subscriptionId?: string | null
) {
  const mappedStatus = mapAsaasStatusToInternal(asaasPayment.status);
  const paidDate =
    asaasPayment.clientPaymentDate || asaasPayment.paymentDate || asaasPayment.confirmedDate;

  const updateData: Record<string, unknown> = {
    asaas_payment_id: asaasPayment.id,
    asaas_subscription_id: subscriptionId || asaasPayment.subscription || null,
    billing_type: asaasPayment.billingType,
    status: mappedStatus,
    due_date: asaasPayment.dueDate || undefined,
    invoice_url: asaasPayment.invoiceUrl || null,
    bank_slip_url: asaasPayment.bankSlipUrl || null,
    raw_gateway_payload: asaasPayment as unknown as Record<string, unknown>,
  };

  if (mappedStatus === 'paid') {
    updateData.paid_at = paidDate ? new Date(`${paidDate.slice(0, 10)}T12:00:00-03:00`).toISOString() : new Date().toISOString();
  }

  if (extras?.pixQr) {
    updateData.pix_qr_code_base64 = extras.pixQr.encodedImage;
    updateData.pix_copy_paste = extras.pixQr.payload;
    updateData.pix_expiration_date = extras.pixQr.expirationDate
      ? new Date(extras.pixQr.expirationDate.replace(' ', 'T')).toISOString()
      : null;
  }

  if (extras?.boletoDigitableLine !== undefined) {
    updateData.boleto_digitable_line = extras.boletoDigitableLine;
  }

  await supabase.from('payments').update(updateData).eq('id', paymentRowId);
}

/**
 * Processes an incoming Asaas Webhook notification idempotently.
 * - Deduplicates repeated event IDs via `public.webhook_events.asaas_event_id`.
 * - Matches payment by `asaas_payment_id`, `externalReference`, or `asaas_subscription_id`.
 * - Prevents out-of-order notifications from downgrading an already-paid charge.
 */
export async function processAsaasWebhookPayload(
  supabase: SupabaseClient,
  rawPayload: Record<string, unknown>
): Promise<{ ok: boolean; duplicate?: boolean; matchedPaymentId?: string | null }> {
  const eventId =
    typeof rawPayload.id === 'string' && rawPayload.id.trim()
      ? rawPayload.id.trim()
      : `fallback_${String(rawPayload.event || 'UNKNOWN')}_${String(
          (rawPayload.payment as { id?: string } | undefined)?.id || Date.now()
        )}`;

  const eventType = typeof rawPayload.event === 'string' ? rawPayload.event : 'UNKNOWN';
  const paymentObj = (rawPayload.payment || null) as AsaasPayment | null;

  // 1. Check idempotency in webhook_events
  const { data: existingEvt } = await supabase
    .from('webhook_events')
    .select('id')
    .eq('asaas_event_id', eventId)
    .maybeSingle();

  if (existingEvt) {
    return { ok: true, duplicate: true };
  }

  await supabase.from('webhook_events').insert({
    asaas_event_id: eventId,
    event_type: eventType,
    asaas_payment_id: paymentObj?.id || null,
    asaas_subscription_id: paymentObj?.subscription || null,
    processed_status: 'received',
    payload: rawPayload,
  });

  if (!paymentObj || !paymentObj.id) {
    return { ok: true, matchedPaymentId: null };
  }

  // 2. Locate corresponding row in public.payments
  let targetRow: PaymentRecord | null = null;

  const { data: byAsaasId } = await supabase
    .from('payments')
    .select('*')
    .eq('asaas_payment_id', paymentObj.id)
    .maybeSingle();

  if (byAsaasId) {
    targetRow = byAsaasId as PaymentRecord;
  }

  // Try matching by externalReference (which equals public.payments.id for single payments)
  if (!targetRow && paymentObj.externalReference) {
    const { data: byExtRef } = await supabase
      .from('payments')
      .select('*')
      .eq('id', paymentObj.externalReference)
      .maybeSingle();

    if (byExtRef) {
      targetRow = byExtRef as PaymentRecord;
    }
  }

  // Try matching subscription installment (Asaas generates subsequent monthly payments under subscription)
  if (!targetRow && paymentObj.subscription) {
    const { data: reg } = await supabase
      .from('registrations')
      .select('id')
      .eq('asaas_subscription_id', paymentObj.subscription)
      .maybeSingle();

    if (reg) {
      const { data: subRows } = await supabase
        .from('payments')
        .select('*')
        .eq('registration_id', reg.id)
        .eq('charge_kind', 'monthly')
        .is('asaas_payment_id', null)
        .order('installment_number', { ascending: true });

      const candidates = (subRows || []) as PaymentRecord[];
      targetRow =
        candidates.find((c) => c.due_date === paymentObj.dueDate) || candidates[0] || null;
    }
  }

  if (!targetRow) {
    await supabase
      .from('webhook_events')
      .update({ processed_status: 'unmatched_payment' })
      .eq('asaas_event_id', eventId);
    return { ok: true, matchedPaymentId: null };
  }

  const incomingStatus = mapAsaasStatusToInternal(paymentObj.status);

  // Monotonic protection: if already 'paid', ignore delayed 'pending' / 'overdue' notifications
  // Only allow transition out of 'paid' on explicit refund / cancellation
  const shouldKeepPaid =
    targetRow.status === 'paid' &&
    incomingStatus !== 'refunded' &&
    incomingStatus !== 'cancelled' &&
    incomingStatus !== 'paid';

  const nextStatus = shouldKeepPaid ? 'paid' : incomingStatus;
  const paidDate =
    paymentObj.clientPaymentDate || paymentObj.paymentDate || paymentObj.confirmedDate;

  await supabase
    .from('payments')
    .update({
      asaas_payment_id: paymentObj.id,
      asaas_subscription_id: paymentObj.subscription || targetRow.asaas_subscription_id,
      billing_type: paymentObj.billingType || targetRow.billing_type,
      status: nextStatus,
      due_date: paymentObj.dueDate || targetRow.due_date,
      invoice_url: paymentObj.invoiceUrl || targetRow.invoice_url,
      bank_slip_url: paymentObj.bankSlipUrl || targetRow.bank_slip_url,
      paid_at:
        nextStatus === 'paid'
          ? targetRow.paid_at ||
            (paidDate
              ? new Date(`${paidDate.slice(0, 10)}T12:00:00-03:00`).toISOString()
              : new Date().toISOString())
          : targetRow.paid_at,
      last_webhook_event: eventType,
      raw_gateway_payload: paymentObj as unknown as Record<string, unknown>,
    })
    .eq('id', targetRow.id);

  await recalculateRegistrationFinancialStatus(supabase, targetRow.registration_id);

  await supabase
    .from('webhook_events')
    .update({ processed_status: 'processed' })
    .eq('asaas_event_id', eventId);

  return { ok: true, matchedPaymentId: targetRow.id };
}

export async function refreshSinglePaymentStatusFromAsaas(
  supabase: SupabaseClient,
  paymentRow: PaymentRecord
): Promise<void> {
  if (!isAsaasConfigured() || !paymentRow.asaas_payment_id) return;
  const enriched = await fetchAsaasPaymentById(paymentRow.asaas_payment_id);
  await applyAsaasChargeToPaymentRow(supabase, paymentRow.id, enriched.payment, {
    pixQr: enriched.pixQr,
    boletoDigitableLine: enriched.boletoDigitableLine,
  });
  await recalculateRegistrationFinancialStatus(supabase, paymentRow.registration_id);
}
