'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  QrCode,
  FileText,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { formatCPF, formatCurrencyBRL, formatPhoneBR, isValidCPF } from '@/lib/utils';
import type { Activity, PaymentMethod } from '@/types/database';

interface RegistrationFormProps {
  activity: Activity;
}

export function RegistrationForm({ activity }: RegistrationFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isIcclaMember, setIsIcclaMember] = useState(true);
  const [congregation, setCongregation] = useState<'jupiara' | 'sapucai'>('jupiara');
  const [originChurch, setOriginChurch] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidCPF(cpf)) {
      setError('Por favor, verifique o CPF digitado.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activitySlug: activity.slug,
          fullName,
          cpf,
          email,
          phone,
          isIcclaMember,
          congregation: isIcclaMember ? congregation : null,
          originChurch: !isIcclaMember ? originChurch : null,
          notes: notes || null,
          preferredPaymentMethod: paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível concluir a inscrição.');
        setSubmitting(false);
        return;
      }

      router.push(`/inscricoes/comprovante/${data.publicToken}`);
    } catch {
      setError('Erro de conexão ao enviar sua inscrição. Tente novamente.');
      setSubmitting(false);
    }
  }

  if (!activity.accepting_registrations) {
    return (
      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 p-6 sm:p-8 text-center space-y-3">
        <h3 className="text-xl font-bold text-[#1f2b45]">Inscrições Encerradas</h3>
        <p className="text-sm text-slate-600">
          As inscrições para esta turma estão encerradas no momento. Em caso de dúvidas, fale com a
          secretaria da ICCLA.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl shadow-xl border border-slate-200/90 p-6 sm:p-8 space-y-6"
    >
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
          Ficha de Inscrição • Turma {activity.cohort_year}
        </span>
        <h3 className="text-xl sm:text-2xl font-bold text-[#1f2b45] mt-1">
          Garanta sua vaga agora
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Se você já iniciou uma inscrição com este CPF nesta turma, seus dados serão recuperados
          sem gerar cobrança duplicada.
        </p>
        {activity.requires_cpf_allowlist && (
          <div className="mt-3 p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#1f2b45] font-medium">
            <strong>Acesso restrito a participantes selecionados:</strong> apenas CPFs previamente
            liberados pela secretaria da ICCLA podem concluir a inscrição nesta atividade.
          </div>
        )}
      </div>

      {/* Member vs Visitor selector */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-700">Vínculo com a igreja</label>
        <div className="grid grid-cols-2 gap-2.5 p-1.5 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setIsIcclaMember(true)}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              isIcclaMember
                ? 'bg-[#1f2b45] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sou membro da ICCLA
          </button>
          <button
            type="button"
            onClick={() => setIsIcclaMember(false)}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              !isIcclaMember
                ? 'bg-[#1f2b45] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sou de outra igreja / visitante
          </button>
        </div>
      </div>

      {isIcclaMember ? (
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            Congregação ICCLA
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'jupiara' as const, label: 'Sede Jupiara' },
              { id: 'sapucai' as const, label: 'ICCLA Sapucaí' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCongregation(item.id)}
                className={`py-3 px-4 rounded-xl border text-sm font-semibold transition ${
                  congregation === item.id
                    ? 'border-[#1f2b45] bg-[#1f2b45]/5 text-[#1f2b45]'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="originChurch" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Igreja / Denominação de origem (opcional)
          </label>
          <input
            id="originChurch"
            type="text"
            value={originChurch}
            onChange={(e) => setOriginChurch(e.target.value)}
            placeholder="Ex.: Igreja Batista, Assembleia de Deus, Visitante..."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
          />
        </div>
      )}

      {/* Personal Info */}
      <div className="space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Nome Completo *
          </label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nome completo para certificado e chamada"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cpf" className="block text-sm font-semibold text-slate-700 mb-1.5">
              CPF *
            </label>
            <input
              id="cpf"
              type="text"
              inputMode="numeric"
              required
              value={cpf}
              onChange={(e) => setCpf(formatCPF(e.target.value))}
              placeholder="000.000.000-00"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Celular / WhatsApp *
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              required
              value={phone}
              onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
              placeholder="(21) 99999-9999"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
            E-mail *
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seuemail@exemplo.com"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
          />
        </div>

        <div>
          <label htmlFor="notes" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Observações (opcional)
          </label>
          <textarea
            id="notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Alguma informação adicional para a secretaria?"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
          />
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="space-y-2.5">
        <label className="block text-sm font-semibold text-slate-700">
          Forma de pagamento preferida
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'PIX' as const, label: 'Pix', sub: 'QR Code imediato', icon: QrCode },
            { id: 'BOLETO' as const, label: 'Boleto', sub: 'Linha digitável', icon: FileText },
            {
              id: 'CREDIT_CARD' as const,
              label: 'Cartão',
              sub: 'Checkout Asaas',
              icon: CreditCard,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const selected = paymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaymentMethod(opt.id)}
                className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1 ${
                  selected
                    ? 'border-[#1f2b45] bg-[#1f2b45] text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icon className={`w-4 h-4 ${selected ? 'text-[#f0cb69]' : 'text-[#1f2b45]'}`} />
                <span className="text-xs sm:text-sm font-bold">{opt.label}</span>
                <span className={`text-[10px] ${selected ? 'text-slate-200' : 'text-slate-500'}`}>
                  {opt.sub}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            Para pagamento com cartão, seus dados são preenchidos diretamente no{' '}
            <strong>checkout oficial criptografado do Asaas</strong>.
          </span>
        </div>
      </div>

      {/* Summary Box */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs text-amber-900/80 font-medium">Resumo da cobrança</div>
          <div className="text-base sm:text-lg font-bold text-[#1f2b45]">
            {formatCurrencyBRL(activity.amount_cents)}
            {activity.billing_mode === 'monthly'
              ? ` / mês (${activity.installments_count}x mensais)`
              : ' (pagamento único)'}
          </div>
          {activity.material_fee_enabled && activity.material_fee_cents ? (
            <div className="text-xs text-amber-900 mt-0.5">
              + {activity.material_fee_label}: {formatCurrencyBRL(activity.material_fee_cents)}
            </div>
          ) : activity.material_fee_note ? (
            <div className="text-xs text-slate-600 mt-0.5">
              Taxa de apostila desativada no momento (valor a definir pela secretaria)
            </div>
          ) : null}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-xl font-bold text-sm sm:text-base bg-iccla-gold-gradient text-white shadow-md hover:opacity-95 disabled:opacity-60 transition"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processando inscrição...
          </>
        ) : (
          <>
            Concluir Inscrição e Ir para Pagamento
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>
    </form>
  );
}
