'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ExternalLink, MessageCircle, Download } from 'lucide-react';
import { formatCPF, formatDateTimeBR, formatPhoneBR } from '@/lib/utils';
import type { Activity, Registration } from '@/types/database';

export interface AdminRegistrationItem extends Registration {
  attendance_count: number;
  paid_charges_count: number;
  total_charges_count: number;
}

export function RegistrationsManager({
  activities,
  registrations,
}: {
  activities: Activity[];
  registrations: AdminRegistrationItem[];
}) {
  const [activityFilter, setActivityFilter] = useState<string>('all');
  const [financialFilter, setFinancialFilter] = useState<string>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const actMap = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (activityFilter !== 'all' && r.activity_id !== activityFilter) return false;
      if (financialFilter !== 'all' && r.financial_status !== financialFilter) return false;
      if (memberFilter === 'member' && !r.is_iccla_member) return false;
      if (memberFilter === 'visitor' && r.is_iccla_member) return false;

      if (q) {
        const matches =
          r.full_name.toLowerCase().includes(q) ||
          r.registration_code.toLowerCase().includes(q) ||
          r.cpf_digits.includes(q) ||
          r.email.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [registrations, activityFilter, financialFilter, memberFilter, search]);

  function exportCsv() {
    const headers = [
      'Codigo',
      'Atividade',
      'Turma',
      'Nome',
      'CPF',
      'Email',
      'Telefone',
      'Vinculo',
      'Situacao_Financeira',
      'Parcelas_Pagas',
      'Presencas',
      'Data_Inscricao',
    ];
    const rows = filtered.map((r) => [
      r.registration_code,
      actMap.get(r.activity_id)?.short_title || '',
      String(r.cohort_year),
      `"${r.full_name.replace(/"/g, '""')}"`,
      formatCPF(r.cpf_digits),
      r.email,
      formatPhoneBR(r.phone),
      r.is_iccla_member
        ? `Membro (${r.congregation === 'sapucai' ? 'Sapucai' : 'Jupiara'})`
        : `Externo (${r.origin_church || 'Visitante'})`,
      r.financial_status,
      `${r.paid_charges_count}/${r.total_charges_count}`,
      String(r.attendance_count),
      formatDateTimeBR(r.created_at),
    ]);
    const csv = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inscritos-iccla-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Filters Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nome, código, CPF ou e-mail..."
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
                {a.short_title} (Turma {a.cohort_year})
              </option>
            ))}
          </select>

          <select
            value={financialFilter}
            onChange={(e) => setFinancialFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-[#1f2b45]"
          >
            <option value="all">Todos os status financeiros</option>
            <option value="paid">Quitado</option>
            <option value="partial">Mensalidade em dia (Parcial)</option>
            <option value="pending">Pendente</option>
            <option value="overdue">Em atraso</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-[#1f2b45]"
            >
              <option value="all">Membros e externos</option>
              <option value="member">Somente membros ICCLA</option>
              <option value="visitor">Somente externos</option>
            </select>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#1f2b45] text-white shrink-0"
              title="Exportar planilha CSV"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        </div>
      </div>

      {/* Registrations List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-[#1f2b45]">Inscritos ({filtered.length})</h2>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhuma inscrição encontrada com os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-semibold">Inscrito</th>
                  <th className="py-3.5 px-4 font-semibold">Atividade</th>
                  <th className="py-3.5 px-4 font-semibold">Vínculo</th>
                  <th className="py-3.5 px-4 font-semibold">Financeiro</th>
                  <th className="py-3.5 px-4 font-semibold">Presenças</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const act = actMap.get(r.activity_id);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#1f2b45]">{r.full_name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {r.registration_code} • CPF {formatCPF(r.cpf_digits)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {r.email} • {formatPhoneBR(r.phone)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">
                          {act?.short_title || 'Atividade'}
                        </div>
                        <div className="text-xs text-slate-500">Turma {r.cohort_year}</div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        {r.is_iccla_member ? (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-blue-50 text-[#1f2b45] font-semibold">
                            ICCLA {r.congregation === 'sapucai' ? 'Sapucaí' : 'Jupiara'}
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                            Externo{r.origin_church ? `: ${r.origin_church}` : ''}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full font-bold ${
                            r.financial_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : r.financial_status === 'partial'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : r.financial_status === 'overdue'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {r.financial_status === 'paid'
                            ? 'Pago'
                            : r.financial_status === 'partial'
                            ? `Em dia (${r.paid_charges_count}/${r.total_charges_count})`
                            : r.financial_status === 'overdue'
                            ? 'Em atraso'
                            : `Pendente (${r.paid_charges_count}/${r.total_charges_count})`}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-bold text-slate-700">
                        {r.attendance_count} encontro(s)
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`https://wa.me/55${r.phone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            title="Falar no WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <Link
                            href={`/inscricoes/comprovante/${r.public_token}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#1f2b45]"
                            title="Abrir credencial e cobranças do inscrito"
                          >
                            Credencial
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
