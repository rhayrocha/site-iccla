'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  QrCode,
  RefreshCw,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import {
  attendanceMethodLabel,
  billingTypeLabel,
  formatCurrencyBRL,
  formatDateBR,
  formatDateTimeBR,
  formatTimeBR,
  paymentStatusLabel,
} from '@/lib/utils';
import type { Activity, AttendanceRecord, PaymentMethod } from '@/types/database';

interface TicketPayment {
  id: string;
  charge_kind: 'enrollment' | 'monthly' | 'material';
  installment_number: number;
  total_installments: number;
  description: string;
  amount_cents: number;
  due_date: string;
  billing_type: string;
  status: string;
  invoice_url: string | null;
  bank_slip_url: string | null;
  boleto_digitable_line: string | null;
  pix_qr_code_base64: string | null;
  pix_copy_paste: string | null;
  pix_expiration_date: string | null;
  paid_at: string | null;
}

interface TicketSession {
  id: string;
  sequence_number: number;
  title: string;
  session_date: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  notes: string | null;
}

interface TicketData {
  gatewayConfigured: boolean;
  registration: {
    id: string;
    registration_code: string;
    public_token: string;
    full_name: string;
    cpf_masked: string;
    email: string;
    is_iccla_member: boolean;
    congregation: 'jupiara' | 'sapucai' | null;
    origin_church: string | null;
    preferred_payment_method: PaymentMethod;
    status: string;
    financial_status: string;
    cohort_year: number;
    created_at: string;
  };
  qrPayload: string;
  qrDataUrl: string;
  activity: Activity;
  sessions: TicketSession[];
  payments: TicketPayment[];
  attendance: AttendanceRecord[];
}

export function ParticipantTicketClient({ token }: { token: string }) {
  const [data, setData] = useState<TicketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadTicket = useCallback(async () => {
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Inscrição não encontrada.');
      } else {
        setData(json);
        setError(null);
      }
    } catch {
      setError('Não foi possível carregar os dados da inscrição.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  async function handleCopy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2500);
    } catch {
      // ignore
    }
  }

  async function handleSwitchOrSyncPayment(billingType?: PaymentMethod, paymentId?: string) {
    setActionLoading(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(token)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_or_switch',
          paymentId,
          billingType,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Não foi possível atualizar a cobrança.');
      } else if (json.gatewayWarning) {
        setNotice(json.gatewayWarning);
      } else {
        setNotice('Dados de pagamento atualizados com sucesso (sem gerar cobrança duplicada).');
      }
      await loadTicket();
    } catch {
      setError('Falha de comunicação ao atualizar pagamento.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCheckPaymentStatus(paymentId?: string) {
    setActionLoading(true);
    setNotice(null);
    try {
      await fetch(`/api/registrations/${encodeURIComponent(token)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'check_status',
          paymentId,
        }),
      });
      await loadTicket();
      setNotice('Situação de pagamento verificada.');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-[#1f2b45]" />
        <p className="text-sm font-medium">Carregando sua credencial e dados de pagamento...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
        <h2 className="text-xl font-bold text-[#1f2b45]">Inscrição não localizada</h2>
        <p className="text-sm text-slate-600">{error || 'Verifique o link utilizado.'}</p>
        <Link
          href="/inscricoes/consultar"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1f2b45] text-white"
        >
          Consultar pelo CPF
        </Link>
      </div>
    );
  }

  const { registration, activity, payments, sessions, attendance } = data;
  const attendanceBySession = new Map(attendance.map((a) => [a.session_id, a]));

  // Current actionable charge: first overdue or pending charge, or first scheduled charge
  const activeCharge =
    payments.find((p) => p.status === 'overdue') ||
    payments.find((p) => p.status === 'pending') ||
    payments.find((p) => p.status === 'scheduled') ||
    payments[0] ||
    null;

  const allPaid = payments.length > 0 && payments.every((p) => p.status === 'paid');

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="bg-iccla-navy-gradient text-white rounded-3xl p-6 sm:p-9 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#d6ad3d] text-slate-950">
              Inscrição Nº {registration.registration_code}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                registration.financial_status === 'paid'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                  : registration.financial_status === 'partial'
                  ? 'bg-blue-500/20 text-blue-200 border-blue-400/40'
                  : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
              }`}
            >
              {registration.financial_status === 'paid'
                ? 'Pagamento Confirmado'
                : registration.financial_status === 'partial'
                ? 'Em dia (Mensalidade Ativa)'
                : 'Aguardando Confirmação de Pagamento'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">{registration.full_name}</h1>
          <p className="text-sm text-slate-200">
            {activity.title} • Turma {registration.cohort_year} • CPF {registration.cpf_masked}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <a
            href={data.qrDataUrl}
            download={`QR-${registration.registration_code}.png`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white text-[#1f2b45] hover:bg-slate-100 transition"
          >
            <Download className="w-4 h-4" />
            Salvar QR Code
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/20 text-white transition"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-sm">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: INDIVIDUAL QR CODE CREDENTIAL */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-lg text-center space-y-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#b6891e]">
              <QrCode className="w-4 h-4" />
              Credencial de Presença
            </span>
            <h2 className="text-xl font-bold text-[#1f2b45]">Seu QR Code Individual</h2>
            <p className="text-xs text-slate-500">
              Apresente este QR Code para a equipe da portaria na chegada de cada encontro.
            </p>
          </div>

          <div className="mx-auto w-56 h-56 sm:w-64 sm:h-64 p-3 rounded-3xl border-2 border-dashed border-[#c99b2e]/60 bg-slate-50 flex items-center justify-center">
            <img
              src={data.qrDataUrl}
              alt={`QR Code de presença ${registration.registration_code}`}
              className="w-full h-full object-contain rounded-xl"
            />
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 space-y-1">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Número de Inscrição
            </div>
            <div className="font-mono text-lg font-bold text-[#1f2b45]">
              {registration.registration_code}
            </div>
            <div className="text-xs text-slate-500">
              {registration.is_iccla_member
                ? `Membro ICCLA (${
                    registration.congregation === 'sapucai' ? 'ICCLA Sapucaí' : 'Sede Jupiara'
                  })`
                : `Visitante${registration.origin_church ? ` • ${registration.origin_church}` : ''}`}
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Guarde o link desta página ou consulte sempre que precisar em{' '}
            <strong className="text-slate-700">Minha Inscrição</strong> usando seu CPF.
          </p>
        </div>

        {/* RIGHT: PAYMENT CENTER & SCHEDULE */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-lg space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
                  Pagamento da Inscrição
                </span>
                <h2 className="text-xl font-bold text-[#1f2b45] mt-0.5">
                  {allPaid ? 'Tudo certo com seu pagamento!' : 'Conclua ou acompanhe seu pagamento'}
                </h2>
              </div>

              {activeCharge && !allPaid && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleCheckPaymentStatus(activeCharge.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:border-[#1f2b45] disabled:opacity-50 transition no-print"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${actionLoading ? 'animate-spin' : ''}`} />
                  Atualizar Status
                </button>
              )}
            </div>

            {allPaid ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-bold text-emerald-950">Pagamento Confirmado!</h3>
                  <p className="text-sm text-emerald-900">
                    Recebemos a confirmação do seu pagamento. Seu QR Code individual já está pronto
                    para uso em todos os encontros desta atividade.
                  </p>
                </div>
              </div>
            ) : activeCharge ? (
              <div className="space-y-5">
                {/* Active Charge Summary */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      {activeCharge.description}
                    </div>
                    <div className="text-2xl font-bold text-[#1f2b45] mt-0.5">
                      {formatCurrencyBRL(activeCharge.amount_cents)}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Vencimento: <strong>{formatDateBR(activeCharge.due_date)}</strong> • Forma:{' '}
                      <strong>{billingTypeLabel(activeCharge.billing_type)}</strong>
                    </div>
                  </div>
                  <span className="self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    {paymentStatusLabel(activeCharge.status)}
                  </span>
                </div>

                {/* Switch Payment Method (Idempotent — updates existing charge!) */}
                <div className="space-y-2 no-print">
                  <label className="block text-xs font-semibold text-slate-600">
                    Deseja trocar a forma de pagamento desta cobrança? (Preserva sua inscrição sem
                    duplicar)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'PIX', label: 'Pix', icon: QrCode },
                        { id: 'BOLETO', label: 'Boleto', icon: FileText },
                        { id: 'CREDIT_CARD', label: 'Cartão', icon: CreditCard },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const isCurrent = activeCharge.billing_type === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleSwitchOrSyncPayment(m.id, activeCharge.id)}
                          className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                            isCurrent
                              ? 'bg-[#1f2b45] text-white border-[#1f2b45]'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-[#1f2b45]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Gateway Not Yet Configured Notice OR Real Asaas Payment Instructions */}
                {!data.gatewayConfigured ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm space-y-2">
                    <div className="font-bold">Cobrança registrada e aguardando ativação Asaas</div>
                    <p>
                      Sua inscrição <strong>{registration.registration_code}</strong> e seu QR Code
                      de presença já estão garantidos. Assim que a chave da conta Asaas da igreja
                      estiver ativa, clique em <strong>Gerar Cobrança</strong> acima para abrir o
                      Pix, Boleto ou Checkout de Cartão.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* PIX DETAILS */}
                    {activeCharge.billing_type === 'PIX' && activeCharge.pix_copy_paste && (
                      <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-4 text-center">
                        <div className="text-sm font-bold text-emerald-950">
                          Pague instantaneamente via Pix
                        </div>
                        {activeCharge.pix_qr_code_base64 && (
                          <img
                            src={`data:image/png;base64,${activeCharge.pix_qr_code_base64}`}
                            alt="QR Code Pix Asaas"
                            className="w-48 h-48 mx-auto rounded-2xl border border-emerald-200 bg-white p-2"
                          />
                        )}
                        <div className="space-y-2 text-left">
                          <div className="text-xs font-semibold text-slate-600">
                            Pix Copia e Cola:
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-xs break-all text-slate-700">
                            {activeCharge.pix_copy_paste}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(activeCharge.pix_copy_paste!, 'pix')}
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 transition"
                          >
                            {copiedField === 'pix' ? (
                              <>
                                <Check className="w-4 h-4" />
                                Código Pix Copiado!
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                Copiar Código Pix
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* BOLETO DETAILS */}
                    {activeCharge.billing_type === 'BOLETO' && (
                      <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                        <div className="text-sm font-bold text-[#1f2b45]">
                          Pagamento por Boleto Bancário
                        </div>
                        {activeCharge.boleto_digitable_line && (
                          <div className="space-y-2">
                            <div className="text-xs text-slate-600">Linha digitável:</div>
                            <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-xs break-all">
                              {activeCharge.boleto_digitable_line}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(activeCharge.boleto_digitable_line!, 'boleto')
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#1f2b45] text-white"
                            >
                              {copiedField === 'boleto' ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  Linha Copiada!
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copiar Linha Digitável
                                </>
                              )}
                            </button>
                          </div>
                        )}
                        {activeCharge.bank_slip_url && (
                          <a
                            href={activeCharge.bank_slip_url}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-white border border-slate-300 text-[#1f2b45] hover:border-[#1f2b45]"
                          >
                            <FileText className="w-4 h-4" />
                            Visualizar / Baixar Boleto PDF
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* OFFICIAL ASAAS HOSTED CHECKOUT LINK (Mandatory for Credit Card + Universal Checkout) */}
                    {activeCharge.invoice_url ? (
                      <a
                        href={activeCharge.invoice_url}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-xl font-bold text-sm bg-iccla-gold-gradient text-white shadow-md hover:opacity-95 transition"
                      >
                        <CreditCard className="w-4 h-4" />
                        {activeCharge.billing_type === 'CREDIT_CARD'
                          ? 'Pagar com Cartão no Checkout Seguro Asaas'
                          : 'Abrir Fatura Completa no Checkout Asaas'}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() =>
                          handleSwitchOrSyncPayment(
                            (activeCharge.billing_type as PaymentMethod) || 'PIX',
                            activeCharge.id
                          )
                        }
                        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-bold text-sm bg-[#1f2b45] text-white"
                      >
                        {actionLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                        Gerar Link de Pagamento no Asaas
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : null}

            {/* Full Installments / Charges Table (especially helpful for Seminário 12 months) */}
            {payments.length > 1 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h3 className="text-sm font-bold text-[#1f2b45]">
                  Cronograma de Parcelas / Mensalidades ({payments.length})
                </h3>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {p.charge_kind === 'monthly'
                            ? `Mensalidade ${p.installment_number}/${p.total_installments}`
                            : p.description}
                        </div>
                        <div className="text-slate-500">
                          Vencimento: {formatDateBR(p.due_date)} • {formatCurrencyBRL(p.amount_cents)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full font-semibold ${
                            p.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : p.status === 'overdue'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : p.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {paymentStatusLabel(p.status)}
                        </span>
                        {p.invoice_url && p.status !== 'paid' && (
                          <a
                            href={p.invoice_url}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-[#1f2b45] text-white font-semibold hover:bg-[#2b3c60]"
                          >
                            Pagar
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SESSIONS & ATTENDANCE HISTORY */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-lg space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
                Encontros & Frequência
              </span>
              <h2 className="text-xl font-bold text-[#1f2b45] mt-0.5">
                Histórico de Presença ({attendance.length}/{sessions.length})
              </h2>
            </div>

            {sessions.length === 0 ? (
              <p className="text-sm text-slate-500">
                Os encontros desta turma aparecerão aqui conforme cadastrados pela secretaria.
              </p>
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => {
                  const att = attendanceBySession.get(s.id);
                  return (
                    <div
                      key={s.id}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        att
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-slate-50 border-slate-200/70'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#1f2b45]">{s.title}</div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#c99b2e]" />
                            {formatDateBR(s.session_date)}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#c99b2e]" />
                            {formatTimeBR(s.starts_at)}
                            {s.ends_at ? ` às ${formatTimeBR(s.ends_at)}` : ''}
                          </span>
                          <span>•</span>
                          <span>{s.location}</span>
                        </div>
                      </div>

                      {att ? (
                        <div className="text-left sm:text-right shrink-0">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Presença Confirmada
                          </span>
                          <div className="text-[11px] text-emerald-900 mt-1">
                            {formatDateTimeBR(att.checked_in_at)} •{' '}
                            {attendanceMethodLabel(att.method)}
                          </div>
                        </div>
                      ) : (
                        <span className="self-start sm:self-center px-3 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-500">
                          Aguardando registro
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
