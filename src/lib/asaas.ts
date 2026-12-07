import { onlyDigits, toISODateSP } from '@/lib/utils';

export type AsaasBillingType = 'PIX' | 'BOLETO' | 'CREDIT_CARD' | 'UNDEFINED';

export interface AsaasCustomer {
  id: string;
  name: string;
  email?: string;
  cpfCnpj: string;
  mobilePhone?: string;
}

export interface AsaasPayment {
  id: string;
  customer: string;
  subscription?: string;
  value: number;
  netValue?: number;
  billingType: AsaasBillingType;
  status: string;
  dueDate: string;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
  confirmedDate?: string | null;
  invoiceUrl?: string | null;
  bankSlipUrl?: string | null;
  description?: string | null;
  externalReference?: string | null;
  deleted?: boolean;
}

export interface AsaasSubscription {
  id: string;
  customer: string;
  billingType: AsaasBillingType;
  value: number;
  nextDueDate: string;
  cycle: string;
  description?: string;
  status: string;
  externalReference?: string;
}

export interface AsaasPixQrCode {
  encodedImage: string;
  payload: string;
  expirationDate: string;
}

export interface EnrichedAsaasCharge {
  payment: AsaasPayment;
  pixQr?: AsaasPixQrCode | null;
  boletoDigitableLine?: string | null;
}

export function isAsaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.trim().length > 5);
}

export function getAsaasBaseUrl(): string {
  const env = (process.env.ASAAS_ENVIRONMENT || 'sandbox').toLowerCase().trim();
  return env === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://api-sandbox.asaas.com/v3';
}

async function asaasFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const apiKey = process.env.ASAAS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('ASAAS_API_KEY não está configurada no ambiente.');
  }

  const baseUrl = getAsaasBaseUrl();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'ICCLA-Plataforma/2.0',
      access_token: apiKey,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const errObj = json as { errors?: Array<{ description?: string; code?: string }> } | null;
    const msg =
      errObj?.errors?.map((e) => e.description || e.code).join('; ') ||
      `Erro na API do Asaas (HTTP ${res.status})`;
    throw new Error(msg);
  }

  return json as T;
}

export function mapAsaasStatusToInternal(
  asaasStatus: string | undefined | null
): 'pending' | 'paid' | 'overdue' | 'refunded' | 'cancelled' {
  switch ((asaasStatus || '').toUpperCase()) {
    case 'RECEIVED':
    case 'CONFIRMED':
    case 'RECEIVED_IN_CASH':
    case 'DUNNING_RECEIVED':
      return 'paid';
    case 'OVERDUE':
    case 'DUNNING_REQUESTED':
      return 'overdue';
    case 'REFUNDED':
    case 'REFUND_REQUESTED':
    case 'REFUND_IN_PROGRESS':
    case 'CHARGEBACK_REQUESTED':
    case 'CHARGEBACK_DISPUTE':
    case 'AWAITING_CHARGEBACK_REVERSAL':
      return 'refunded';
    case 'DELETED':
      return 'cancelled';
    default:
      return 'pending';
  }
}

export async function findOrCreateAsaasCustomer(params: {
  name: string;
  cpfDigits: string;
  email: string;
  phone: string;
  externalReference: string;
  existingCustomerId?: string | null;
}): Promise<string> {
  const cpf = onlyDigits(params.cpfDigits);
  const mobilePhone = onlyDigits(params.phone);

  if (params.existingCustomerId) {
    try {
      const existing = await asaasFetch<AsaasCustomer & { deleted?: boolean }>(
        `/customers/${encodeURIComponent(params.existingCustomerId)}`
      );
      if (existing && existing.id && !existing.deleted) {
        return existing.id;
      }
    } catch {
      // Fallback to search by CPF
    }
  }

  const list = await asaasFetch<{ data?: Array<AsaasCustomer & { deleted?: boolean }> }>(
    `/customers?cpfCnpj=${encodeURIComponent(cpf)}&limit=5`
  );

  const active = list.data?.find((c) => !c.deleted);
  if (active) {
    return active.id;
  }

  const created = await asaasFetch<AsaasCustomer>('/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: params.name.trim(),
      cpfCnpj: cpf,
      email: params.email.trim(),
      mobilePhone: mobilePhone.length >= 10 ? mobilePhone : undefined,
      externalReference: params.externalReference,
      notificationDisabled: false,
    }),
  });

  return created.id;
}

export async function enrichAsaasPaymentDetails(
  payment: AsaasPayment
): Promise<EnrichedAsaasCharge> {
  let pixQr: AsaasPixQrCode | null = null;
  let boletoDigitableLine: string | null = null;

  const isUnpaid = !['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH', 'REFUNDED'].includes(
    (payment.status || '').toUpperCase()
  );

  if (isUnpaid && payment.billingType === 'PIX') {
    try {
      pixQr = await asaasFetch<AsaasPixQrCode>(
        `/payments/${encodeURIComponent(payment.id)}/pixQrCode`
      );
    } catch {
      pixQr = null;
    }
  }

  if (isUnpaid && payment.billingType === 'BOLETO') {
    try {
      const slip = await asaasFetch<{ identificationField?: string }>(
        `/payments/${encodeURIComponent(payment.id)}/identificationField`
      );
      boletoDigitableLine = slip.identificationField || null;
    } catch {
      boletoDigitableLine = null;
    }
  }

  return {
    payment,
    pixQr,
    boletoDigitableLine,
  };
}

/**
 * Idempotently creates or updates an Asaas single payment (Pix, Boleto, or Credit Card hosted checkout).
 * Prevents duplicate charges when a participant retries payment or changes payment method.
 */
export async function createOrUpdateAsaasSinglePayment(params: {
  customerId: string;
  billingType: AsaasBillingType;
  amountCents: number;
  dueDate: string;
  description: string;
  externalReference: string; // matches public.payments.id
  existingAsaasPaymentId?: string | null;
}): Promise<EnrichedAsaasCharge> {
  const valueReais = Number((params.amountCents / 100).toFixed(2));
  const todayISO = toISODateSP();
  const safeDueDate = params.dueDate < todayISO ? todayISO : params.dueDate;

  let existing: AsaasPayment | null = null;

  if (params.existingAsaasPaymentId) {
    try {
      const fetched = await asaasFetch<AsaasPayment>(
        `/payments/${encodeURIComponent(params.existingAsaasPaymentId)}`
      );
      if (fetched && !fetched.deleted) {
        existing = fetched;
      }
    } catch {
      existing = null;
    }
  }

  if (!existing) {
    const byRef = await asaasFetch<{ data?: AsaasPayment[] }>(
      `/payments?externalReference=${encodeURIComponent(params.externalReference)}&limit=5`
    );
    existing = byRef.data?.find((p) => !p.deleted) || null;
  }

  if (existing) {
    const internalStatus = mapAsaasStatusToInternal(existing.status);
    // If already paid, never overwrite or create another charge!
    if (internalStatus === 'paid') {
      return { payment: existing, pixQr: null, boletoDigitableLine: null };
    }

    // If pending or overdue and billingType or expired dueDate needs refresh, update the SAME charge
    if (
      (internalStatus === 'pending' || internalStatus === 'overdue') &&
      (existing.billingType !== params.billingType || existing.dueDate < todayISO)
    ) {
      const updated = await asaasFetch<AsaasPayment>(
        `/payments/${encodeURIComponent(existing.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            billingType: params.billingType,
            value: valueReais,
            dueDate: existing.dueDate < todayISO ? todayISO : existing.dueDate,
            description: params.description,
          }),
        }
      );
      return enrichAsaasPaymentDetails(updated);
    }

    return enrichAsaasPaymentDetails(existing);
  }

  const created = await asaasFetch<AsaasPayment>('/payments', {
    method: 'POST',
    body: JSON.stringify({
      customer: params.customerId,
      billingType: params.billingType,
      value: valueReais,
      dueDate: safeDueDate,
      description: params.description,
      externalReference: params.externalReference,
    }),
  });

  return enrichAsaasPaymentDetails(created);
}

/**
 * Idempotently creates or reuses an Asaas monthly subscription (up to maxPayments, e.g. 12 months for Seminário)
 * and fetches its generated payments.
 */
export async function createOrReuseAsaasSubscription(params: {
  customerId: string;
  billingType: AsaasBillingType;
  amountCents: number;
  nextDueDate: string;
  maxPayments: number;
  description: string;
  externalReference: string; // matches public.registrations.id
  existingSubscriptionId?: string | null;
}): Promise<{ subscription: AsaasSubscription; payments: AsaasPayment[] }> {
  const valueReais = Number((params.amountCents / 100).toFixed(2));
  const todayISO = toISODateSP();
  const safeNextDueDate = params.nextDueDate < todayISO ? todayISO : params.nextDueDate;

  let subscription: AsaasSubscription | null = null;

  if (params.existingSubscriptionId) {
    try {
      const fetched = await asaasFetch<AsaasSubscription & { deleted?: boolean }>(
        `/subscriptions/${encodeURIComponent(params.existingSubscriptionId)}`
      );
      if (fetched && fetched.id && !fetched.deleted) {
        subscription = fetched;
      }
    } catch {
      subscription = null;
    }
  }

  if (!subscription) {
    const byRef = await asaasFetch<{ data?: Array<AsaasSubscription & { deleted?: boolean }> }>(
      `/subscriptions?externalReference=${encodeURIComponent(params.externalReference)}&limit=5`
    );
    subscription = byRef.data?.find((s) => !s.deleted && s.status !== 'INACTIVE') || null;
  }

  if (!subscription) {
    subscription = await asaasFetch<AsaasSubscription>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify({
        customer: params.customerId,
        billingType: params.billingType,
        value: valueReais,
        nextDueDate: safeNextDueDate,
        cycle: 'MONTHLY',
        maxPayments: params.maxPayments,
        description: params.description,
        externalReference: params.externalReference,
      }),
    });
  } else if (subscription.billingType !== params.billingType) {
    try {
      subscription = await asaasFetch<AsaasSubscription>(
        `/subscriptions/${encodeURIComponent(subscription.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            billingType: params.billingType,
            updatePendingPayments: true,
          }),
        }
      );
    } catch {
      // Keep existing subscription if update fails
    }
  }

  const subPayments = await asaasFetch<{ data?: AsaasPayment[] }>(
    `/subscriptions/${encodeURIComponent(subscription.id)}/payments?limit=24`
  );

  const activePayments = (subPayments.data || [])
    .filter((p) => !p.deleted)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    subscription,
    payments: activePayments,
  };
}

export async function fetchAsaasPaymentById(asaasPaymentId: string): Promise<EnrichedAsaasCharge> {
  const payment = await asaasFetch<AsaasPayment>(
    `/payments/${encodeURIComponent(asaasPaymentId)}`
  );
  return enrichAsaasPaymentDetails(payment);
}
