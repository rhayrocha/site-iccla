import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  MapPin,
  QrCode,
  Users,
} from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { RegistrationForm } from '@/components/inscricoes/RegistrationForm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatCurrencyBRL, formatDateBR, formatTimeBR } from '@/lib/utils';
import type { Activity, ActivitySession } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('activities')
    .select('title, subtitle')
    .eq('slug', slug)
    .maybeSingle();

  if (!data) {
    return { title: 'Atividade não encontrada' };
  }

  return {
    title: `Inscrição: ${data.title}`,
    description: data.subtitle || `Inscreva-se em ${data.title} na ICCLA.`,
  };
}

export default async function ActivityDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const supabase = await createSupabaseServerClient();

  const { data: actData } = await supabase
    .from('activities')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!actData) {
    notFound();
  }

  const activity = actData as Activity;

  const { data: sessionsData } = await supabase
    .from('activity_sessions')
    .select('*')
    .eq('activity_id', activity.id)
    .eq('cohort_year', activity.cohort_year)
    .order('session_date', { ascending: true })
    .order('starts_at', { ascending: true });

  const sessions = (sessionsData || []) as ActivitySession[];
  const included = Array.isArray(activity.included_items) ? activity.included_items : [];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader solid />

      <main className="flex-1 pt-28 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/inscricoes"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#1f2b45] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para todas as atividades
            </Link>

            <Link
              href="/inscricoes/consultar"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full bg-white border border-slate-300 text-slate-700 hover:border-[#1f2b45]"
            >
              <QrCode className="w-3.5 h-3.5 text-[#c99b2e]" />
              Já me inscrevi • Ver meu QR Code
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Details, Calendar, Pricing & Sessions */}
            <div className="lg:col-span-7 space-y-8">
              <div className="bg-iccla-navy-gradient text-white rounded-3xl p-7 sm:p-10 shadow-lg space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#d6ad3d] text-slate-950">
                    {activity.badge}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-amber-200 border border-white/15">
                    Turma {activity.cohort_year}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-bold leading-tight">{activity.title}</h1>

                {activity.subtitle && (
                  <p className="text-amber-100/90 text-base leading-relaxed">{activity.subtitle}</p>
                )}

                <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                  {activity.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-xs text-[#f0cb69] font-semibold uppercase tracking-wider mb-1">
                      <Calendar className="w-4 h-4" />
                      Calendário
                    </div>
                    <div className="text-sm font-semibold">{activity.schedule_summary}</div>
                  </div>

                  <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-xs text-[#f0cb69] font-semibold uppercase tracking-wider mb-1">
                      <MapPin className="w-4 h-4" />
                      Local & Público
                    </div>
                    <div className="text-sm font-semibold">{activity.location}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{activity.target_audience}</div>
                  </div>
                </div>
              </div>

              {/* Pricing & What's Included */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#b6891e]">
                      <CreditCard className="w-4 h-4" />
                      Investimento & Condições
                    </div>
                    <h2 className="text-xl font-bold text-[#1f2b45] mt-1">
                      {activity.billing_mode === 'monthly'
                        ? 'Mensalidade acessível durante o ciclo anual'
                        : 'Taxa única com material completo incluso'}
                    </h2>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 text-left sm:text-right shrink-0">
                    <div className="text-2xl font-bold text-[#1f2b45]">
                      {formatCurrencyBRL(activity.amount_cents)}
                      {activity.billing_mode === 'monthly' && (
                        <span className="text-sm font-semibold text-slate-600"> / mês</span>
                      )}
                    </div>
                    <div className="text-xs text-amber-900">
                      {activity.billing_mode === 'monthly'
                        ? `Duração de ${activity.installments_count} meses`
                        : 'Pagamento único via Pix, Boleto ou Cartão'}
                    </div>
                  </div>
                </div>

                {included.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                      O que está contemplado:
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {included.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Apostila / Material Fee Info Box */}
                {activity.material_fee_enabled && activity.material_fee_cents ? (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
                    <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>{activity.material_fee_label}:</strong>{' '}
                      {formatCurrencyBRL(activity.material_fee_cents)}
                      {activity.material_fee_due_date
                        ? ` com vencimento em ${formatDateBR(activity.material_fee_due_date)}.`
                        : '.'}
                    </div>
                  </div>
                ) : activity.material_fee_note ? (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
                    <Info className="w-5 h-5 text-[#1f2b45] shrink-0 mt-0.5" />
                    <div>
                      <strong>Sobre a apostila:</strong> {activity.material_fee_note}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Scheduled Sessions / Encontros */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
                      Controle de Presença por Encontro
                    </span>
                    <h2 className="text-xl font-bold text-[#1f2b45] mt-0.5">
                      Encontros Programados ({sessions.length})
                    </h2>
                  </div>
                  <Users className="w-6 h-6 text-slate-400" />
                </div>

                {sessions.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    As datas detalhadas dos encontros serão divulgadas pela secretaria.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#1f2b45]">{s.title}</div>
                          {s.notes && <div className="text-xs text-slate-500 mt-0.5">{s.notes}</div>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                            <Calendar className="w-3.5 h-3.5 text-[#c99b2e]" />
                            {formatDateBR(s.session_date)}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                            <Clock className="w-3.5 h-3.5 text-[#c99b2e]" />
                            {formatTimeBR(s.starts_at)}
                            {s.ends_at ? ` às ${formatTimeBR(s.ends_at)}` : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  Ao concluir sua inscrição, você receberá um <strong>QR Code individual</strong>{' '}
                  válido para confirmar sua presença na chegada de cada encontro.
                </p>
              </div>
            </div>

            {/* Right Column: Sticky Registration Form */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <RegistrationForm activity={activity} />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
