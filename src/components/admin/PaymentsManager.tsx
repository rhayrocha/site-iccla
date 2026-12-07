'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import {
  billingTypeLabel,
  formatCurrencyBRL,
  formatDateBR,
  formatDateTimeBR,
  paymentStatusLabel,
} from '@/lib/utils';
import type { Activity, PaymentRecord } from '@/types/database';

export interface AdminPaymentItem extends PaymentRecord {
  participant_name: string;
  registration_code: string;
  public_token: string;
}

export function PaymentsManager({
  activities,
  payments,
}: {
  activities: Activity[];
  payments: AdminPaymentItem[];
}) {
  const [activityFilter, setActivityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState('all');
  const [search, setSearch] = useState('');

  const actMap = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (activityFilter !== 'all' && p.activity_id !== activityFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (kindFilter !== 'all' && p.charge_kind !== kindFilter) return false;
      if (q) {
        const matches =
          p.participant_name.toLowerCase().includes(q) ||
          p.registration_code.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.asaas_payment_id || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [payments, activityFilter, statusFilter, kindFilter, search]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Participante, código ou ID Asaas..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1f2b45]"
          />
        </div>

        <select
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-[#1f2b45]"
        >
          <option value="all">Todas as atividades</option>
          {activities.map((a) => (
            <option key={a.id} value={a.id}>
              {a.short_title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-[#1f2b45]"
        >
          <option value="all">Todos os status</option>
          <option value="paid">Pago</option>
          <option value="pending">Aguardando pagamento</option>
          <option value="scheduled">Mensalidade programada</option>
          <option value="overdue">Vencida</option>
          <option value="refunded">Estornada</option>
        </select>

        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-[#1f2b45]"
        >
          <option value="all">Todos os tipos de cobrança</option>
          <option value="enrollment">Taxa Única (Inscrição)</option>
          <option value="monthly">Mensalidade</option>
          <option value="material">Taxa de Apostila</option>
        </select>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-bold text-[#1f2b45]">
            Cobranças e Mensalidades ({filtered.length})
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhuma cobrança encontrada com os filtros atuais.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-semibold">Inscrito</th>
                  <th className="py-3.5 px-4 font-semibold">Cobrança / Parcela</th>
                  <th className="py-3.5 px-4 font-semibold">Valor & Vencimento</th>
                  <th className="py-3.5 px-4 font-semibold">Forma</th>
                  <th className="py-3.5 px-4 font-semibold">Situação</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Fatura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#1f2b45]">{p.participant_name}</div>
                      <div className="text-xs font-mono text-slate-500">
                        {p.registration_code} • {actMap.get(p.activity_id)?.short_title}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">
                        {p.charge_kind === 'monthly'
                          ? `Mensalidade ${p.installment_number}/${p.total_installments}`
                          : p.charge_kind === 'material'
                          ? 'Taxa de Apostila'
                          : 'Pagamento Único'}
                      </div>
                      {p.asaas_payment_id && (
                        <div className="text-[11px] font-mono text-slate-400">
                          Asaas: {p.asaas_payment_id}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#1f2b45]">
                        {formatCurrencyBRL(p.amount_cents)}
                      </div>
                      <div className="text-xs text-slate-500">
                        Venc.: {formatDateBR(p.due_date)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      {billingTypeLabel(p.billing_type)}
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-bold ${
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
                      {p.paid_at && (
                        <div className="text-[11px] text-emerald-700 mt-0.5">
                          em {formatDateTimeBR(p.paid_at)}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {p.invoice_url ? (
                        <a
                          href={p.invoice_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#1f2b45]"
                        >
                          Asaas
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
