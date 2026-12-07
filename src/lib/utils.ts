export function formatCurrencyBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function onlyDigits(value: string): string {
  return (value || '').replace(/\D/g, '');
}

export function formatCPF(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function maskCPF(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length !== 11) return value;
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

export function isValidCPF(rawCpf: string): boolean {
  const cpf = onlyDigits(rawCpf);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(cpf[10]);
}

export function formatPhoneBR(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function formatDateBR(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatTimeBR(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  return timeStr.slice(0, 5).replace(':', 'h');
}

export function formatDateTimeBR(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnlyBR(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function addDaysISO(baseDate: Date, days: number): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return toISODateSP(d);
}

export function toISODateSP(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function buildMonthlyDueDate(baseFirstDueDate: string, monthOffset: number, preferredDay?: number | null): string {
  const [yStr, mStr, dStr] = baseFirstDueDate.slice(0, 10).split('-');
  const baseYear = Number(yStr);
  const baseMonthIndex = Number(mStr) - 1;
  const day = preferredDay && preferredDay >= 1 && preferredDay <= 28 ? preferredDay : Math.min(Number(dStr) || 5, 28);

  const targetMonthTotal = baseMonthIndex + monthOffset;
  const year = baseYear + Math.floor(targetMonthTotal / 12);
  const month = (targetMonthTotal % 12) + 1;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function attendanceMethodLabel(method: string): string {
  switch (method) {
    case 'participant_qr':
      return 'QR Code Individual';
    case 'event_qr':
      return 'QR Code do Encontro';
    case 'manual':
      return 'Presença Manual';
    default:
      return method;
  }
}

export function paymentStatusLabel(status: string): string {
  switch (status) {
    case 'paid':
      return 'Pago';
    case 'pending':
      return 'Aguardando pagamento';
    case 'scheduled':
      return 'Programada';
    case 'overdue':
      return 'Vencida';
    case 'refunded':
      return 'Estornada';
    case 'cancelled':
      return 'Cancelada';
    default:
      return status;
  }
}

export function billingTypeLabel(type: string): string {
  switch (type) {
    case 'PIX':
      return 'Pix';
    case 'BOLETO':
      return 'Boleto Bancário';
    case 'CREDIT_CARD':
      return 'Cartão de Crédito';
    case 'UNDEFINED':
      return 'Checkout Asaas';
    default:
      return type;
  }
}
