'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  ScanLine,
  Download,
  CheckCircle2,
  Clock,
  Calendar,
  Loader2,
} from 'lucide-react';
import {
  attendanceMethodLabel,
  formatDateBR,
  formatDateTimeBR,
  formatTimeBR,
} from '@/lib/utils';
import type { Activity, ActivitySession, AttendanceRecord, Registration } from '@/types/database';

export function SessionsAttendanceManager({
  activities,
  sessions,
  registrations,
  attendance,
}: {
  activities: Activity[];
  sessions: ActivitySession[];
  registrations: Pick<
    Registration,
    'id' | 'activity_id' | 'cohort_year' | 'full_name' | 'registration_code' | 'status'
  >[];
  attendance: AttendanceRecord[];
}) {
  const router = useRouter();
  const [selectedSessionId, setSelectedSessionId] = useState<string>(sessions[0]?.id || '');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create session form state
  const defaultAct = activities[0];
  const [activityId, setActivityId] = useState(defaultAct?.id || '');
  const [cohortYear, setCohortYear] = useState(defaultAct?.cohort_year || 2027);
  const [sequenceNumber, setSequenceNumber] = useState(sessions.length + 1);
  const [title, setTitle] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [startsAt, setStartsAt] = useState('19:30');
  const [endsAt, setEndsAt] = useState('22:00');
  const [location, setLocation] = useState('ICCLA');
  const [notes, setNotes] = useState('');

  const actMap = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  const sessionParticipants = useMemo(() => {
    if (!selectedSession) return [];
    return registrations
      .filter(
        (r) =>
          r.activity_id === selectedSession.activity_id &&
          r.cohort_year === selectedSession.cohort_year &&
          r.status !== 'cancelled'
      )
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [registrations, selectedSession]);

  const sessionAttendanceMap = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    for (const a of attendance) {
      if (a.session_id === selectedSessionId) {
        m.set(a.registration_id, a);
      }
    }
    return m;
  }, [attendance, selectedSessionId]);

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity_id: activityId,
          cohort_year: Number(cohortYear),
          sequence_number: Number(sequenceNumber),
          title,
          session_date: sessionDate,
          starts_at: startsAt,
          ends_at: endsAt || null,
          location,
          notes: notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Erro ao criar encontro.');
      } else {
        setShowCreate(false);
        setTitle('');
        setNotes('');
        setSelectedSessionId(json.session.id);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSession(id: string) {
    if (!window.confirm('Deseja realmente excluir este encontro e sua lista de presença?')) return;
    const res = await fetch(`/api/admin/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      router.refresh();
    }
  }

  function exportAttendanceCsv() {
    if (!selectedSession) return;
    const headers = [
      'Encontro',
      'Data',
      'Codigo_Inscricao',
      'Participante',
      'Presenca',
      'Horario_Registro',
      'Metodo',
      'Registrado_Por',
    ];
    const rows = sessionParticipants.map((p) => {
      const att = sessionAttendanceMap.get(p.id);
      return [
        `"${selectedSession.title.replace(/"/g, '""')}"`,
        formatDateBR(selectedSession.session_date),
        p.registration_code,
        `"${p.full_name.replace(/"/g, '""')}"`,
        att ? 'Presente' : 'Ausente',
        att ? formatDateTimeBR(att.checked_in_at) : '',
        att ? attendanceMethodLabel(att.method) : '',
        att?.recorded_by_name || (att ? 'Auto-checkin participante' : ''),
      ];
    });
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `presenca-${selectedSession.session_date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#1f2b45] text-white hover:bg-[#2c3d61] transition"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Fechar Formulário' : 'Novo Encontro / Data'}
        </button>
      </div>

      {/* Create Session Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateSession}
          className="bg-white rounded-3xl p-6 border border-slate-200 shadow-md space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1f2b45]">Cadastrar Novo Encontro</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Atividade</label>
              <select
                value={activityId}
                onChange={(e) => {
                  setActivityId(e.target.value);
                  const found = actMap.get(e.target.value);
                  if (found) setCohortYear(found.cohort_year);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.short_title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ano da Turma
              </label>
              <input
                type="number"
                required
                value={cohortYear}
                onChange={(e) => setCohortYear(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nº Ordem</label>
              <input
                type="number"
                required
                value={sequenceNumber}
                onChange={(e) => setSequenceNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Título do Encontro *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: 2ª Aula — Seminário de Líderes"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Local *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="ICCLA Sapucaí ou Sede Jupiara"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Data *</label>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Início *</label>
              <input
                type="time"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Término</label>
              <input
                type="time"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações sobre material ou recepção"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {error && <p className="text-xs text-red-700 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-iccla-gold-gradient text-white"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Salvar Encontro
          </button>
        </form>
      )}

      {/* Sessions Grid + Attendance Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-[#1f2b45] px-1">
            Encontros Cadastrados ({sessions.length})
          </h2>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {sessions.map((s) => {
              const act = actMap.get(s.activity_id);
              const isSelected = s.id === selectedSessionId;
              const presentCount = attendance.filter((a) => a.session_id === s.id).length;

              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedSessionId(s.id)}
                  className={`cursor-pointer p-4 rounded-2xl border transition ${
                    isSelected
                      ? 'border-[#1f2b45] bg-[#1f2b45]/5 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#b6891e]">
                        {act?.short_title} • Turma {s.cohort_year}
                      </span>
                      <h3 className="text-sm font-bold text-[#1f2b45] mt-0.5">{s.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSession(s.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      title="Excluir encontro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#c99b2e]" />
                      {formatDateBR(s.session_date)} • {formatTimeBR(s.starts_at)}
                    </span>
                    <span className="font-bold text-emerald-700">{presentCount} presente(s)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Date Attendance List */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          {!selectedSession ? (
            <p className="text-sm text-slate-500">Selecione um encontro ao lado.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
                    Lista de Presença • {formatDateBR(selectedSession.session_date)}
                  </span>
                  <h2 className="text-xl font-bold text-[#1f2b45]">{selectedSession.title}</h2>
                  <p className="text-xs text-slate-500">
                    {sessionAttendanceMap.size} presentes de {sessionParticipants.length} inscritos
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/painel/portaria?session=${selectedSession.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1f2b45] text-white"
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    Abrir Chamada
                  </Link>
                  <button
                    type="button"
                    onClick={exportAttendanceCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Exportar CSV
                  </button>
                </div>
              </div>

              {sessionParticipants.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Ainda não há inscritos para esta atividade/turma.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {sessionParticipants.map((p) => {
                    const att = sessionAttendanceMap.get(p.id);
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <div className="font-bold text-[#1f2b45]">{p.full_name}</div>
                          <div className="text-xs font-mono text-slate-500">
                            {p.registration_code}
                          </div>
                        </div>

                        {att ? (
                          <div className="text-left sm:text-right">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Presente • {formatDateTimeBR(att.checked_in_at)}
                            </span>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {attendanceMethodLabel(att.method)}
                              {att.recorded_by_name
                                ? ` • Responsável: ${att.recorded_by_name}`
                                : ' • Pelo participante'}
                            </div>
                          </div>
                        ) : (
                          <span className="self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                            <Clock className="w-3 h-3" />
                            Sem registro
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
