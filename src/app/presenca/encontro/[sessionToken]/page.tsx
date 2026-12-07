'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Lock,
  AlertTriangle,
  Calendar,
  MapPin,
  Loader2,
  QrCode,
} from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import {
  attendanceMethodLabel,
  formatCPF,
  formatDateBR,
  formatTimeBR,
  formatTimeOnlyBR,
} from '@/lib/utils';

interface SessionInfo {
  session: {
    id: string;
    title: string;
    session_date: string;
    starts_at: string;
    ends_at: string | null;
    location: string;
    self_checkin_open: boolean;
  };
  activity: {
    id: string;
    title: string;
    short_title: string;
    slug: string;
  };
}

interface CheckinResponse {
  outcome: 'confirmed' | 'already_registered';
  record: {
    checked_in_at: string;
    method: string;
    recorded_by_name: string | null;
  };
  participant: {
    registration_code: string;
    participant_name: string;
  };
}

export default function EventQrSelfCheckinPage() {
  const params = useParams<{ sessionToken: string }>();
  const sessionToken = params.sessionToken;

  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [cpf, setCpf] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckinResponse | null>(null);

  useEffect(() => {
    async function fetchInfo() {
      try {
        const res = await fetch(`/api/attendance/event-qr/${encodeURIComponent(sessionToken)}`, {
          cache: 'no-store',
        });
        const json = await res.json();
        if (!res.ok) {
          setLoadError(json.error || 'Encontro não encontrado.');
        } else {
          setInfo(json);
        }
      } catch {
        setLoadError('Erro ao carregar dados do encontro.');
      } finally {
        setLoading(false);
      }
    }
    if (sessionToken) fetchInfo();
  }, [sessionToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/attendance/event-qr/${encodeURIComponent(sessionToken)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cpf, identifier }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || 'Não foi possível confirmar presença.');
      } else {
        setResult(json);
      }
    } catch {
      setSubmitError('Falha de conexão. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader solid />

      <main className="flex-1 pt-28 pb-20">
        <div className="max-w-lg mx-auto px-4 sm:px-6 space-y-6">
          {loading ? (
            <div className="py-20 flex flex-col items-center gap-3 text-slate-600">
              <Loader2 className="w-8 h-8 animate-spin text-[#1f2b45]" />
              <p className="text-sm">Carregando registro de presença do encontro...</p>
            </div>
          ) : loadError || !info ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4 shadow-sm">
              <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
              <h1 className="text-xl font-bold text-[#1f2b45]">Link de Presença Indisponível</h1>
              <p className="text-sm text-slate-600">{loadError}</p>
              <Link
                href="/"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1f2b45] text-white"
              >
                Voltar ao Início
              </Link>
            </div>
          ) : (
            <>
              {/* Session Header */}
              <div className="bg-iccla-navy-gradient text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#f0cb69]">
                  <QrCode className="w-3.5 h-3.5" />
                  Confirmação de Presença
                </div>
                <h1 className="text-2xl font-bold">{info.session.title}</h1>
                <p className="text-sm text-amber-100">{info.activity.title}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-200 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#f0cb69]" />
                    {formatDateBR(info.session.session_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#f0cb69]" />
                    {formatTimeBR(info.session.starts_at)}
                    {info.session.ends_at ? ` às ${formatTimeBR(info.session.ends_at)}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#f0cb69]" />
                    {info.session.location}
                  </span>
                </div>
              </div>

              {/* Closed State */}
              {!info.session.self_checkin_open ? (
                <div className="bg-white rounded-3xl p-7 border border-amber-200 text-center space-y-3 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-bold text-[#1f2b45]">
                    Registro por QR do Encontro Encerrado
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    No momento, a confirmação automática pelo QR Code da entrada não está aberta.
                    Apresente seu <strong>QR Code individual</strong> para a equipe da portaria!
                  </p>
                  <Link
                    href="/inscricoes/consultar"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#1f2b45] text-white"
                  >
                    Abrir Meu QR Code Individual
                  </Link>
                </div>
              ) : result ? (
                /* Confirmation / Duplicate Result */
                <div
                  className={`rounded-3xl p-7 border shadow-lg space-y-4 text-center ${
                    result.outcome === 'confirmed'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <CheckCircle2
                    className={`w-14 h-14 mx-auto ${
                      result.outcome === 'confirmed' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold">
                      {result.outcome === 'confirmed'
                        ? 'Presença Confirmada!'
                        : 'Presença Já Havia Sido Registrada'}
                    </h2>
                    <p className="text-base font-semibold">{result.participant.participant_name}</p>
                    <p className="text-xs font-mono opacity-80">
                      Inscrição {result.participant.registration_code}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/80 border border-current/15 text-xs space-y-1">
                    <div>
                      <strong>Horário do registro:</strong>{' '}
                      {formatTimeOnlyBR(result.record.checked_in_at)}
                    </div>
                    <div>
                      <strong>Método registrado:</strong>{' '}
                      {attendanceMethodLabel(result.record.method)}
                    </div>
                    {result.record.recorded_by_name && (
                      <div>
                        <strong>Confirmado por:</strong> {result.record.recorded_by_name}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setCpf('');
                      setIdentifier('');
                    }}
                    className="text-xs font-bold underline"
                  >
                    Confirmar outro participante neste celular
                  </button>
                </div>
              ) : (
                /* Validation Form */
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-bold text-[#1f2b45]">Valide sua inscrição</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Informe seu CPF e o número da sua inscrição (ou e-mail cadastrado) para
                      registrar sua presença neste encontro.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="checkin-cpf"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Seu CPF *
                    </label>
                    <input
                      id="checkin-cpf"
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
                    <label
                      htmlFor="checkin-id"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Número de Inscrição ou E-mail *
                    </label>
                    <input
                      id="checkin-id"
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Ex.: ECCLA-2027-0001 ou seuemail@exemplo.com"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-xl font-bold text-sm bg-iccla-gold-gradient text-white shadow-md hover:opacity-95 disabled:opacity-60 transition"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Confirmando presença...
                      </>
                    ) : (
                      'Confirmar Minha Presença'
                    )}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
