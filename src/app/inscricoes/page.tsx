import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { QrCode, ShieldCheck, CreditCard, Users } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { ActivityCard } from '@/components/site/ActivityCard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Activity } from '@/types/database';

export const metadata: Metadata = {
  title: 'Inscrições — Cursos, ECCLA e Seminário de Líderes',
  description:
    'Inscreva-se nas escolas, seminários e atividades da ICCLA. Aberto a membros da igreja e participantes externos, com pagamento online e QR Code de presença.',
};

export const dynamic = 'force-dynamic';

export default async function InscricoesPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('activities')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  const activities = (data || []) as Activity[];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader solid />

      <main className="flex-1 pt-28 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Hero Header */}
          <div className="bg-iccla-navy-gradient rounded-3xl p-7 sm:p-12 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#f0cb69] border border-white/15">
                Capacitação & Formação Cristã
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                Inscrições ICCLA
              </h1>
              <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                Nossas escolas e seminários são abertos tanto para{' '}
                <strong className="text-white">membros da ICCLA</strong> (Sede Jupiara e Filial
                Sapucaí) quanto para{' '}
                <strong className="text-white">irmãos, líderes e visitantes de outras igrejas</strong>
                . Faça sua inscrição, pague via Pix, boleto ou cartão e receba seu QR Code de
                presença.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-5 sm:p-6 space-y-3 lg:max-w-xs w-full">
              <div className="flex items-center gap-2 text-[#f0cb69] font-semibold text-sm">
                <QrCode className="w-5 h-5" />
                Já realizou sua inscrição?
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                Acesse seu comprovante, segunda via de pagamento ou apresente seu QR Code individual
                na entrada dos encontros.
              </p>
              <Link
                href="/inscricoes/consultar"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-white text-[#1f2b45] hover:bg-slate-100 transition"
              >
                Consultar Minha Inscrição
              </Link>
            </div>
          </div>

          {/* Highlights Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1f2b45]">Membros e Visitantes</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Inscrições abertas para toda a família ICCLA e participantes de outras
                  denominações.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1f2b45]">Pix, Boleto ou Cartão</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pagamento integrado ao Asaas com confirmação automática e checkout seguro para
                  cartão.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1f2b45] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1f2b45]">QR Code por Encontro</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Credencial digital individual pronta no celular para leitura rápida na chegada de
                  cada aula.
                </p>
              </div>
            </div>
          </div>

          {/* Activities Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {activities.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
