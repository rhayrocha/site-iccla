'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  QrCode,
  ScanLine,
  Search,
  Users,
  Lock,
  Unlock,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  Maximize2,
  X,
} from 'lucide-react';
import { QrCameraScanner } from '@/components/attendance/QrCameraScanner';
import {
  attendanceMethodLabel,
  formatDateBR,
  formatTimeBR,
  formatTimeOnlyBR,
} from '@/lib/utils';
import type { Activity, ActivitySession, AttendanceRecord, CheckinCard } from '@/types/database';

export interface SessionOption extends ActivitySession {
  activity_title: string;
  activity_short_title: string;
}

interface SessionAttendancePayload {
  session: ActivitySession;
  activity: Activity;
  participants: CheckinCard[];
  attendance: AttendanceRecord[];
  eventCheckinUrl: string;
  eventQrDataUrl: string;
}

interface FeedbackBanner {
  type: 'confirmed' | 'already_registered' | 'error';
  title: string;
  participantName?: string;
  registrationCode?: string;
  detail: string;
  paymentConfirmed?: boolean;
}

export function PortariaWorkspace({
  sessions,
  initialSessionId,
}: {
  sessions: SessionOption[];
  initialSessionId?: string;
}) {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    initialSessionId || sessions[0]?.id || ''
  );
  // Default mode is participant_qr ("Use esse fluxo como padrão")
  const [activeTab, setActiveTab] = useState<'participant_qr' | 'event_qr' | 'manual'>(
    'participant_qr'
  );

  const [payload, setPayload] = useState<SessionAttendancePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [fullscreenQr, setFullscreenQr] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const loadSessionData = useCallback(async (sessionId: string) => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/attendance/session/${encodeURIComponent(sessionId)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (res.ok) {
        setPayload(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSessionId) {
      setFeedback(null);
      loadSessionData(selectedSessionId);
    }
  }, [selectedSessionId, loadSessionData]);

  async function handleParticipantQrScan(qrInput: string) {
    if (!selectedSessionId || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/attendance/staff-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'participant_qr',
          sessionId: selectedSessionId,
          qrInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          title: 'Não foi possível registrar',
          detail: json.error || 'QR Code inválido.',
        });
      } else if (json.outcome === 'confirmed') {
        setFeedback({
          type: 'confirmed',
          title: 'Presença Confirmada!',
          participantName: json.participant.participant_name,
          registrationCode: json.participant.registration_code,
          paymentConfirmed: json.participant.payment_confirmed,
          detail: `Registrada às ${formatTimeOnlyBR(json.record.checked_in_at)} via QR Code Individual por ${
            json.record.recorded_by_name || 'equipe'
          }.`,
        });
        await loadSessionData(selectedSessionId);
      } else {
        setFeedback({
          type: 'already_registered',
          title: 'Presença Já Registrada Anteriormente',
          participantName: json.participant.participant_name,
          registrationCode: json.participant.registration_code,
          paymentConfirmed: json.participant.payment_confirmed,
          detail: `Já constava desde ${formatTimeOnlyBR(
            json.record.checked_in_at
          )} (${attendanceMethodLabel(json.record.method)}${
            json.record.recorded_by_name ? ` • por ${json.record.recorded_by_name}` : ''
          }). Nenhum registro duplicado foi criado.`,
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        title: 'Falha de conexão',
        detail: 'Verifique a internet do celular e tente escanear novamente.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleManualCheckin(registrationId: string) {
    if (!selectedSessionId || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/attendance/staff-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'manual',
          sessionId: selectedSessionId,
          registrationId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          title: 'Erro na marcação manual',
          detail: json.error || 'Não foi possível confirmar presença.',
        });
      } else if (json.outcome === 'confirmed') {
        setFeedback({
          type: 'confirmed',
          title: 'Presença Manual Confirmada!',
          participantName: json.participant.participant_name,
          registrationCode: json.participant.registration_code,
          paymentConfirmed: json.participant.payment_confirmed,
          detail: `Registrada às ${formatTimeOnlyBR(json.record.checked_in_at)} manualmente por ${
            json.record.recorded_by_name || 'equipe'
          }.`,
        });
      } else {
        setFeedback({
          type: 'already_registered',
          title: 'Presença Já Constava na Lista',
          participantName: json.participant.participant_name,
          registrationCode: json.participant.registration_code,
          paymentConfirmed: json.participant.payment_confirmed,
          detail: `Registrada anteriormente às ${formatTimeOnlyBR(
            json.record.checked_in_at
          )} (${attendanceMethodLabel(json.record.method)}).`,
        });
      }
      await loadSessionData(selectedSessionId);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleEventQr(open: boolean, rotateToken = false) {
    if (!selectedSessionId || busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/attendance/session/${encodeURIComponent(selectedSessionId)}/toggle-qr`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ open, rotateToken }),
        }
      );
      if (res.ok) {
        await loadSessionData(selectedSessionId);
      }
    } finally {
      setBusy(false);
    }
  }

  const attendanceMap = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    for (const rec of payload?.attendance || []) {
      m.set(rec.registration_id, rec);
    }
    return m;
  }, [payload?.attendance]);

  const filteredParticipants = useMemo(() => {
    const list = payload?.participants || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.participant_name.toLowerCase().includes(q) ||
        p.registration_code.toLowerCase().includes(q)
    );
  }, [payload?.participants, searchQuery]);

  if (sessions.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-2">
        <h2 className="text-lg font-bold text-[#1f2b45]">Nenhum encontro cadastrado</h2>
        <p className="text-sm text-slate-600">
          Peça à secretaria para cadastrar os encontros da atividade antes de iniciar a chamada.
        </p>
      </div>
    );
  }

  const totalEnrolled = payload?.participants.length || 0;
  const totalPresent = payload?.attendance.length || 0;

  return (
    <div className="space-y-6">
      {/* 1. SESSION SELECTOR & LIVE STATS */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="portaria-session-select"
              className="block text-xs font-bold uppercase tracking-wider text-[#b6891e]"
            >
              Encontro Selecionado para Chamada
            </label>
            <select
              id="portaria-session-select"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 font-semibold text-sm text-[#1f2b45] focus:bg-white focus:border-[#1f2b45] outline-none"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.activity_short_title}] {formatDateBR(s.session_date)} ({formatTimeBR(s.starts_at)}) —{' '}
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <div className="text-xl font-bold text-emerald-800 tabular-nums">
                {totalPresent}{' '}
                <span className="text-xs font-normal text-emerald-700">/ {totalEnrolled}</span>
              </div>
              <div className="text-[11px] font-semibold text-emerald-800">Presentes</div>
            </div>

            <button
              type="button"
              onClick={() => loadSessionData(selectedSessionId)}
              disabled={loading}
              className="p-3 rounded-xl border border-slate-300 text-slate-700 hover:border-[#1f2b45]"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 2. MODE TABS (Default: QR Code Individual) */}
        <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('participant_qr')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === 'participant_qr'
                ? 'bg-[#1f2b45] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScanLine className="w-4 h-4 shrink-0" />
            <span>QR Individual</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('event_qr')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === 'event_qr'
                ? 'bg-[#1f2b45] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>QR do Encontro</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === 'manual'
                ? 'bg-[#1f2b45] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Manual / Lista</span>
          </button>
        </div>
      </div>

      {/* INSTANT FEEDBACK BANNER */}
      {feedback && (
        <div
          className={`rounded-3xl p-5 border-2 shadow-md flex items-start justify-between gap-4 ${
            feedback.type === 'confirmed'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : feedback.type === 'already_registered'
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-red-50 border-red-400 text-red-950'
          }`}
        >
          <div className="flex items-start gap-3.5">
            {feedback.type === 'confirmed' ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle
                className={`w-8 h-8 shrink-0 mt-0.5 ${
                  feedback.type === 'already_registered' ? 'text-amber-600' : 'text-red-600'
                }`}
              />
            )}
            <div className="space-y-1">
              <div className="text-base sm:text-lg font-bold">{feedback.title}</div>
              {feedback.participantName && (
                <div className="text-sm font-bold">
                  {feedback.participantName}{' '}
                  <span className="font-mono text-xs font-normal opacity-80">
                    ({feedback.registrationCode})
                  </span>
                </div>
              )}
              <div className="text-xs sm:text-sm opacity-90">{feedback.detail}</div>
              {feedback.paymentConfirmed === false && (
                <div className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-200/80 text-amber-950">
                  Observação: pagamento ainda consta pendente
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1.5 rounded-lg hover:bg-black/5"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1 (DEFAULT): QR CODE INDIVIDUAL SCANNER */}
      {activeTab === 'participant_qr' && (
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Fluxo Padrão da Portaria
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-[#1f2b45]">
                Escanear QR Code Individual do Participante
              </h2>
            </div>
            {busy && <Loader2 className="w-5 h-5 animate-spin text-[#1f2b45]" />}
          </div>

          <QrCameraScanner onScan={handleParticipantQrScan} disabled={busy} />
        </div>
      )}

      {/* TAB 2: QR CODE DO ENCONTRO (ENTRANCE DISPLAY + OPEN/CLOSE CONTROL) */}
      {activeTab === 'event_qr' && payload && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
                Auto-Check-in na Entrada
              </span>
              <h2 className="text-xl font-bold text-[#1f2b45]">QR Code do Encontro</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Exiba este código na entrada para que o próprio participante escaneie e valide sua
                inscrição.
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleToggleEventQr(!payload.session.self_checkin_open)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 ${
                payload.session.self_checkin_open
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {payload.session.self_checkin_open ? (
                <>
                  <Lock className="w-4 h-4" />
                  Encerrar Registro por QR
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  Abrir Registro por QR
                </>
              )}
            </button>
          </div>

          <div className="flex flex-col items-center text-center space-y-4">
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                payload.session.self_checkin_open
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border border-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  payload.session.self_checkin_open ? 'bg-emerald-600 animate-ping' : 'bg-slate-400'
                }`}
              />
              {payload.session.self_checkin_open
                ? 'REGISTRO ABERTO — Participantes podem escanear agora'
                : 'REGISTRO ENCERRADO — Clique em "Abrir Registro por QR" para liberar'}
            </span>

            <div
              className={`p-4 rounded-3xl border-2 bg-white transition ${
                payload.session.self_checkin_open
                  ? 'border-emerald-500 shadow-lg'
                  : 'border-slate-200 opacity-50'
              }`}
            >
              <img
                src={payload.eventQrDataUrl}
                alt="QR Code do Encontro"
                className="w-60 h-60 sm:w-72 sm:h-72 object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setFullscreenQr(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#1f2b45] text-white"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Modo Telão / Totem
              </button>

              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(payload.eventCheckinUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Link Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MANUAL CHECK-IN & PARTICIPANTS LIST */}
      {activeTab === 'manual' && (
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
                Busca Rápida
              </span>
              <h2 className="text-xl font-bold text-[#1f2b45]">
                Presença Manual & Lista do Encontro
              </h2>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar participante pelo nome ou nº de inscrição (ex.: ECCLA-2027-0001)..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
            />
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {filteredParticipants.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhum inscrito encontrado com esse filtro para esta turma.
              </div>
            ) : (
              filteredParticipants.map((p) => {
                const att = attendanceMap.get(p.registration_id);
                return (
                  <div
                    key={p.registration_id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#1f2b45]">
                          {p.participant_name}
                        </span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {p.registration_code}
                        </span>
                        {!p.payment_confirmed && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            Pag. Pendente
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.is_iccla_member
                          ? `Membro ICCLA (${
                              p.congregation === 'sapucai' ? 'Sapucaí' : 'Sede Jupiara'
                            })`
                          : 'Visitante / Outra Igreja'}
                      </div>
                    </div>

                    {att ? (
                      <div className="text-left sm:text-right shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Presente às {formatTimeOnlyBR(att.checked_in_at)}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {attendanceMethodLabel(att.method)}
                          {att.recorded_by_name ? ` • ${att.recorded_by_name}` : ''}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleManualCheckin(p.registration_id)}
                        className="self-start sm:self-center px-4 py-2 rounded-xl text-xs font-bold bg-[#1f2b45] text-white hover:bg-[#2c3e63] disabled:opacity-50 transition shrink-0"
                      >
                        Marcar Presença
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* FULLSCREEN KIOSK MODAL FOR EVENT QR */}
      {fullscreenQr && payload && (
        <div className="fixed inset-0 z-50 bg-[#161f33] text-white flex flex-col items-center justify-center p-6 text-center">
          <button
            type="button"
            onClick={() => setFullscreenQr(false)}
            className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="max-w-lg space-y-5">
            <img
              src="/assets/logo-branca.png"
              alt="ICCLA"
              className="h-12 mx-auto object-contain"
            />
            <div>
              <div className="text-xs uppercase tracking-widest text-[#f0cb69] font-bold">
                {payload.activity.title}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">{payload.session.title}</h2>
            </div>

            <div className="bg-white p-5 rounded-3xl inline-block shadow-2xl">
              <img
                src={payload.eventQrDataUrl}
                alt="QR Code do Encontro"
                className="w-72 h-72 sm:w-80 sm:h-80 object-contain"
              />
            </div>

            <p className="text-sm text-slate-200">
              Escaneie com a câmera do seu celular e informe seu CPF para confirmar presença.
            </p>

            <div className="flex items-center justify-center gap-4">
              <span className="px-4 py-2 rounded-full bg-white/10 text-sm font-bold">
                Presentes confirmados: {totalPresent}
              </span>
              <button
                type="button"
                onClick={() => handleToggleEventQr(!payload.session.self_checkin_open)}
                className={`px-4 py-2 rounded-full text-sm font-bold ${
                  payload.session.self_checkin_open ? 'bg-red-600' : 'bg-emerald-600'
                }`}
              >
                {payload.session.self_checkin_open ? 'Encerrar QR' : 'Abrir QR'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
