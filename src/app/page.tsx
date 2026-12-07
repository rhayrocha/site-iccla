import React from 'react';
import Link from 'next/link';
import {
  Calendar,
  MapPin,
  Heart,
  BookOpen,
  GraduationCap,
  QrCode,
  Instagram,
  Phone,
  Mail,
  Users,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { CountdownCard, type SpecialCountdownItem } from '@/components/site/CountdownCard';
import { PixGivingCard } from '@/components/site/PixGivingCard';
import { ContactForm } from '@/components/site/ContactForm';
import { ActivityCard } from '@/components/site/ActivityCard';
import { ICCLA_INFO } from '@/lib/church-data';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Activity, ActivitySession } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();

  const [{ data: activitiesData }, { data: sessionsData }] = await Promise.all([
    supabase
      .from('activities')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('activity_sessions')
      .select('id, title, session_date, starts_at, location, activity_id')
      .order('session_date', { ascending: true })
      .limit(10),
  ]);

  const activities = (activitiesData || []) as Activity[];
  const sessions = (sessionsData || []) as Pick<
    ActivitySession,
    'id' | 'title' | 'session_date' | 'starts_at' | 'location' | 'activity_id'
  >[];

  const specialCountdownItems: SpecialCountdownItem[] = sessions.map((s) => ({
    title: s.title,
    tag: `Encontro • ${s.location}`,
    desc: `Encontro agendado na ${s.location}. Prepare seu QR Code de inscrição!`,
    isoDateTime: `${s.session_date}T${s.starts_at.slice(0, 5)}:00-03:00`,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* HERO SECTION */}
      <section
        id="inicio"
        className="bg-iccla-hero relative pt-32 pb-28 sm:pt-40 sm:pb-36 text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-medium text-amber-200">
              <Sparkles className="w-4 h-4 text-[#f0cb69]" />
              Bem-vindo à nossa família da fé
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
              Igreja Comunidade Cristã{' '}
              <span className="text-[#f0cb69] block sm:inline">Luz da Aurora</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              &ldquo;Lançando a Rede&rdquo; — Somos uma comunidade comprometida em amar a Deus,
              acolher pessoas e compartilhar a esperança transformadora de Jesus em Santa Cruz, Rio
              de Janeiro.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
              <Link
                href="/inscricoes"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm sm:text-base bg-iccla-gold-gradient text-white shadow-lg hover:opacity-95 transition"
              >
                <GraduationCap className="w-5 h-5" />
                Inscrições Abertas
              </Link>
              <a
                href="#cultos"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm sm:text-base bg-white text-[#1f2b45] hover:bg-slate-100 transition shadow-sm"
              >
                <Calendar className="w-4 h-4" />
                Ver Horários
              </a>
              <a
                href="#unidades"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm sm:text-base bg-white/10 hover:bg-white/20 border border-white/25 text-white transition"
              >
                <MapPin className="w-4 h-4" />
                Conheça nossos endereços
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* DYNAMIC MULTI-SERVICE & EVENT COUNTDOWN */}
      <CountdownCard specialItems={specialCountdownItems} />

      {/* INSCRIÇÕES & CAPACITAÇÃO SECTION */}
      <section id="inscricoes" className="py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
                Formação Ministerial & Cursos
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45]">
                Inscrições Abertas na ICCLA
              </h2>
              <p className="text-slate-600 text-base">
                Capacitação bíblica aberta tanto para membros da ICCLA quanto para irmãos e líderes
                de outras igrejas. Inscreva-se online, escolha a forma de pagamento e receba seu QR
                Code de presença.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/inscricoes/consultar"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:border-[#1f2b45] hover:text-[#1f2b45] transition"
              >
                <QrCode className="w-4 h-4 text-[#c99b2e]" />
                Consultar Minha Inscrição
              </Link>
              <Link
                href="/inscricoes"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#1f2b45] hover:bg-slate-200/60 transition"
              >
                Ver página completa
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {activities.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} showPrice={false} />
            ))}
          </div>
        </div>
      </section>

      {/* QUEM SOMOS SECTION */}
      <section id="sobre" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
                  Nossa Essência
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45] leading-tight">
                  Uma comunidade fundamentada no amor de Cristo
                </h2>
              </div>

              <p className="text-slate-600 leading-relaxed">
                A <strong>Igreja Comunidade Cristã Luz da Aurora (ICCLA)</strong> nasceu no coração
                de Deus com a missão de ser um farol de esperança e acolhimento em Santa Cruz. Sob o
                lema <em>&ldquo;Lançando a Rede&rdquo;</em>, dedicamos nossas vidas a compartilhar o
                evangelho prático, relevante e transformador.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Acreditamos que a igreja não é um templo de pedras, mas uma família viva composta
                por pessoas reais. Um lugar onde você pode crescer espiritualmente, desenvolver
                amizades verdadeiras e encontrar o seu propósito divino, seja na nossa Sede ou
                Filial.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                    <Heart className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-[#1f2b45]">Acolhimento</h4>
                  <p className="text-sm text-slate-600">
                    Aqui você é aceito e amado. Existe um lugar especial para você e sua família.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#1f2b45] flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-[#1f2b45]">Palavra de Verdade</h4>
                  <p className="text-sm text-slate-600">
                    Mensagens fundamentadas na Bíblia, aplicáveis no seu dia a dia.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1 rounded-3xl overflow-hidden shadow-md border border-slate-200 aspect-[4/5]">
                <img
                  src="/assets/dentro1.jpg"
                  alt="Culto de Adoração na ICCLA"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="col-span-2 sm:col-span-1 space-y-4">
                <div className="rounded-3xl overflow-hidden shadow-md border border-slate-200 aspect-[4/3]">
                  <img
                    src="/assets/dentro2.jpg"
                    alt="Membros louvando a Deus na ICCLA"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-3xl overflow-hidden shadow-md border border-slate-200 aspect-[4/3]">
                  <img
                    src="/assets/fora.jpg"
                    alt="Fachada ICCLA Sapucaí"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AGENDA SEMANAL DE CULTOS */}
      <section id="cultos" className="py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
              Agenda Semanal
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45]">
              Nossos Cultos e Encontros
            </h2>
            <p className="text-slate-600">
              Participe de nossos cultos. Faça uma visita em um dos endereços mais próximo de você!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {(['jupiara', 'sapucai'] as const).map((key) => {
              const unit = ICCLA_INFO.units[key];
              const isSede = key === 'jupiara';
              return (
                <div
                  key={key}
                  className={`rounded-3xl p-6 sm:p-8 border shadow-md ${
                    isSede
                      ? 'bg-iccla-navy-gradient text-white border-[#2e3f66]'
                      : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 pb-6 mb-6 border-b border-current/10">
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2 ${
                          isSede
                            ? 'bg-[#d6ad3d] text-slate-950'
                            : 'bg-slate-100 text-[#1f2b45]'
                        }`}
                      >
                        {unit.badge}
                      </span>
                      <h3 className="text-2xl font-bold">{unit.name}</h3>
                    </div>
                    <Clock className={`w-7 h-7 ${isSede ? 'text-[#f0cb69]' : 'text-[#c99b2e]'}`} />
                  </div>

                  <div className="space-y-4">
                    {unit.services.map((srv) => (
                      <div
                        key={srv.title}
                        className={`p-4 sm:p-5 rounded-2xl border ${
                          isSede
                            ? srv.highlight
                              ? 'bg-white/12 border-[#f0cb69]/40'
                              : 'bg-white/5 border-white/10'
                            : srv.highlight
                            ? 'bg-amber-50/60 border-amber-200'
                            : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div
                          className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                            isSede ? 'text-[#f0cb69]' : 'text-[#b6891e]'
                          }`}
                        >
                          {srv.timeBadge}
                        </div>
                        <h4 className="text-base sm:text-lg font-bold mb-1">{srv.title}</h4>
                        <p
                          className={`text-sm leading-relaxed ${
                            isSede ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {srv.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* NOSSOS ENDEREÇOS */}
      <section id="unidades" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
              Onde Estamos
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45]">
              Visite em um dos nossos endereços
            </h2>
            <p className="text-slate-600">
              Temos dois locais ativos em Santa Cruz para acolher você e sua família.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {(['jupiara', 'sapucai'] as const).map((key) => {
              const unit = ICCLA_INFO.units[key];
              return (
                <div
                  key={key}
                  className="bg-[#f8f8f6] rounded-3xl p-6 sm:p-8 border border-slate-200/90 flex flex-col justify-between gap-6 shadow-sm"
                >
                  <div className="space-y-5">
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2 ${
                          key === 'jupiara'
                            ? 'bg-iccla-gold-gradient text-white'
                            : 'bg-[#1f2b45] text-white'
                        }`}
                      >
                        {unit.badge}
                      </span>
                      <h3 className="text-2xl font-bold text-[#1f2b45]">{unit.name}</h3>
                    </div>

                    <ul className="space-y-4 text-sm text-slate-600">
                      <li className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-[#c99b2e] shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-slate-800 block">Endereço:</strong>
                          {unit.addressLine1}
                          <br />
                          {unit.addressLine2}
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <Instagram className="w-5 h-5 text-[#c99b2e] shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-slate-800 block">Instagram:</strong>
                          <a
                            href={unit.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#1f2b45] font-semibold hover:underline"
                          >
                            {unit.instagramHandle}
                          </a>
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-[#c99b2e] shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-slate-800 block">Horários principais:</strong>
                          {unit.mainSchedule}
                        </div>
                      </li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <a
                      href={unit.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold bg-[#1f2b45] text-white hover:bg-[#2b3b5e] transition"
                    >
                      <MapPin className="w-4 h-4" />
                      Como Chegar
                    </a>
                    <a
                      href={unit.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold bg-white border border-slate-300 text-slate-800 hover:border-[#1f2b45] transition"
                    >
                      <Instagram className="w-4 h-4" />
                      Seguir Instagram
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTRIBUIÇÃO / PIX */}
      <section id="contribuir" className="py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
                  Generosidade e Fé
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45] leading-tight">
                  Sua contribuição expande o Reino de Deus
                </h2>
              </div>

              <p className="text-slate-600 leading-relaxed">
                Na ICCLA, acreditamos que a entrega dos dízimos e ofertas é um ato de adoração, fé e
                gratidão a tudo o que Deus tem realizado em nossas vidas. Sua generosidade financia
                a pregação do evangelho, a manutenção do templo e os projetos de ação social em
                nossa comunidade.
              </p>

              <blockquote className="p-6 rounded-2xl bg-white border-l-4 border-[#c99b2e] shadow-sm text-slate-700 italic space-y-2">
                <p>
                  &ldquo;Trazei todos os dízimos à casa do tesouro... e provai-me nisto, diz o
                  Senhor dos Exércitos, se eu não vos abrir as janelas do céu, e não derramar sobre
                  vós uma bênção tal até que não haja lugar suficiente para ela.&rdquo;
                </p>
                <footer className="not-italic text-xs font-bold text-[#1f2b45] uppercase tracking-wider">
                  Malaquias 3:10
                </footer>
              </blockquote>
            </div>

            <div className="lg:col-span-6">
              <PixGivingCard />
            </div>
          </div>
        </div>
      </section>

      {/* FALE CONOSCO */}
      <section id="contato" className="py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#b6891e]">
              Contato
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1f2b45]">Fale Conosco</h2>
            <p className="text-slate-600">
              Dúvidas, pedidos de oração ou informações? Envie uma mensagem e responderemos o mais
              breve possível.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-[#f8f8f6] border border-slate-200/80">
                <div className="w-11 h-11 rounded-xl bg-[#1f2b45] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#1f2b45]">WhatsApp Secretaria</h4>
                  <a
                    href={`https://wa.me/${ICCLA_INFO.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    {ICCLA_INFO.whatsappFormatted}
                  </a>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Atendimento para membros, visitantes e inscritos
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-5 rounded-2xl bg-[#f8f8f6] border border-slate-200/80">
                <div className="w-11 h-11 rounded-xl bg-[#1f2b45] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#1f2b45]">E-mail</h4>
                  <p className="text-sm text-slate-700">{ICCLA_INFO.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-5 rounded-2xl bg-[#f8f8f6] border border-slate-200/80">
                <div className="w-11 h-11 rounded-xl bg-[#1f2b45] text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#1f2b45]">Mídias Sociais</h4>
                  <p className="text-sm text-slate-600">
                    Acompanhe nossas transmissões semanais e avisos no Instagram e YouTube.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
