import React from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight, CheckCircle2, Users, CreditCard, Lock } from 'lucide-react';
import type { Activity } from '@/types/database';
import { formatCurrencyBRL, formatDateBR } from '@/lib/utils';

interface ActivityCardProps {
  activity: Activity;
  showPrice?: boolean;
}

export function ActivityCard({ activity, showPrice = true }: ActivityCardProps) {
  const included = Array.isArray(activity.included_items) ? activity.included_items : [];

  return (
    <div className="bg-white rounded-3xl shadow-lg border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-[#c99b2e]/50 transition group">
      <div className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200">
            {activity.badge} • Turma {activity.cohort_year}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {activity.requires_cpf_allowlist && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1f2b45] border border-blue-200">
                <Lock className="w-3 h-3" />
                Selecionados
              </span>
            )}
            {activity.accepting_registrations ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Inscrições Abertas
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Inscrições Encerradas
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#1f2b45] group-hover:text-[#2c3e66] transition leading-snug">
            {activity.title}
          </h3>
          {activity.subtitle && (
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{activity.subtitle}</p>
          )}
        </div>

        {/* Calendar (& optional Price Highlights) */}
        <div className={`grid grid-cols-1 ${showPrice ? 'sm:grid-cols-2' : ''} gap-3 pt-1`}>
          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <Calendar className="w-3.5 h-3.5 text-[#c99b2e]" />
              Calendário
            </div>
            <div className="text-sm font-semibold text-slate-800">{activity.schedule_summary}</div>
          </div>

          {showPrice && (
            <div className="bg-amber-50/60 rounded-2xl p-3.5 border border-amber-200/70">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900/70 uppercase tracking-wider mb-1">
                <CreditCard className="w-3.5 h-3.5 text-[#c99b2e]" />
                Investimento
              </div>
              <div className="text-base font-bold text-[#1f2b45]">
                {formatCurrencyBRL(activity.amount_cents)}
                {activity.billing_mode === 'monthly' ? (
                  <span className="text-xs font-medium text-slate-600"> / mês</span>
                ) : (
                  <span className="text-xs font-medium text-slate-600"> único</span>
                )}
              </div>
              {activity.material_fee_enabled && activity.material_fee_cents ? (
                <div className="text-xs text-amber-900 mt-0.5">
                  + {activity.material_fee_label}: {formatCurrencyBRL(activity.material_fee_cents)}
                  {activity.material_fee_due_date
                    ? ` (venc. ${formatDateBR(activity.material_fee_due_date)})`
                    : ''}
                </div>
              ) : activity.material_fee_note ? (
                <div className="text-[11px] text-slate-600 mt-0.5">
                  + Taxa de apostila com valor a definir
                </div>
              ) : null}
            </div>
          )}
        </div>

        {included.length > 0 && (
          <ul className="space-y-2 pt-1">
            {included.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <Users className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{activity.target_audience}</span>
        </div>
      </div>

      <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-2">
        <Link
          href={`/inscricoes/${activity.slug}`}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-semibold text-sm bg-[#1f2b45] text-white hover:bg-[#2b3b5e] transition shadow-sm"
        >
          Ver Detalhes e Inscrever-se
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
