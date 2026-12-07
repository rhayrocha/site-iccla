'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  KeyRound,
  UserPlus,
  ListPlus,
  Trash2,
  Search,
  CheckCircle2,
  Clock,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { formatCPF, formatDateTimeBR } from '@/lib/utils';
import type { Activity, ActivityAllowedCpf, Registration } from '@/types/database';

export function AllowedCpfsManager({
  activities,
  allowedCpfs,
  registrations,
}: {
  activities: Activity[];
  allowedCpfs: ActivityAllowedCpf[];
  registrations: Pick<
    Registration,
    'id' | 'activity_id' | 'cohort_year' | 'cpf_digits' | 'registration_code' | 'full_name' | 'status'
  >[];
}) {
  const router = useRouter();
  const defaultActivity =
    activities.find((a) => a.requires_cpf_allowlist) || activities[0] || null;

  const [selectedActivityId, setSelectedActivityId] = useState(defaultActivity?.id || '');
  const [inputMode, setInputMode] = useState<'single' | 'bulk'>('single');

  const [cpf, setCpf] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [notes, setNotes] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [search, setSearch] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) || null,
    [activities, selectedActivityId]
  );

  const regByCpf = useMemo(() => {
    const m = new Map<string, (typeof registrations)[number]>();
    if (!selectedActivity) return m;
    for (const r of registrations) {
      if (
        r.activity_id === selectedActivity.id &&
        r.cohort_year === selectedActivity.cohort_year &&
        r.status !== 'cancelled'
      ) {
        m.set(r.cpf_digits, r);
      }
    }
    return m;
  }, [registrations, selectedActivity]);

  const filteredList = useMemo(() => {
    if (!selectedActivity) return [];
    const q = search.trim().toLowerCase();
    return allowedCpfs.filter((item) => {
      if (
        item.activity_id !== selectedActivity.id ||
        item.cohort_year !== selectedActivity.cohort_year
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.cpf_digits.includes(q.replace(/\D/g, '') || '__none__') ||
        formatCPF(item.cpf_digits).includes(q) ||
        (item.participant_name || '').toLowerCase().includes(q)
      );
    });
  }, [allowedCpfs, selectedActivity, search]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedActivity) return;
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/admin/allowed-cpfs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityId: selectedActivity.id,
          cohortYear: selectedActivity.cohort_year,
          mode: inputMode,
          cpf,
          participantName,
          notes,
          bulkText,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Não foi possível liberar o(s) CPF(s).');
      } else {
        const inv = Array.isArray(json.invalidEntries) ? json.invalidEntries : [];
        setMessage(
          inv.length > 0
            ? `${json.savedCount} CPF(s) liberado(s). Ignorados por formato inválido: ${inv.join(', ')}`
            : `${json.savedCount} CPF(s) liberado(s) com sucesso para ${selectedActivity.short_title} (${selectedActivity.cohort_year})!`
        );
        setCpf('');
        setParticipantName('');
        setNotes('');
        setBulkText('');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    if (!window.confirm('Remover este CPF da lista de liberação?')) return;
    const res = await fetch(`/api/admin/allowed-cpfs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Activity Selector */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 space-y-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#b6891e]">
            Atividade & Turma
          </label>
          <select
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-semibold text-sm text-[#1f2b45]"
          >
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} (Turma {a.cohort_year}) —{' '}
                {a.requires_cpf_allowlist ? 'Restrito a CPFs liberados' : 'Inscrição aberta geral'}
              </option>
            ))}
          </select>
        </div>

        {selectedActivity && !selectedActivity.requires_cpf_allowlist && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Esta atividade está com inscrição aberta geral. Para restringi-la a CPFs, ative a
              opção em <strong>Turmas & Apostila</strong>.
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Single or Bulk CPFs */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#c99b2e]" />
            <h2 className="text-lg font-bold text-[#1f2b45]">Liberar CPFs</h2>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setInputMode('single')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
                inputMode === 'single'
                  ? 'bg-[#1f2b45] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Individual
            </button>
            <button
              type="button"
              onClick={() => setInputMode('bulk')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
                inputMode === 'bulk'
                  ? 'bg-[#1f2b45] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListPlus className="w-3.5 h-3.5" />
              Vários de uma vez
            </button>
          </div>

          {inputMode === 'single' ? (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  CPF do participante selecionado *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={cpf}
                  onChange={(e) => setCpf(formatCPF(e.target.value))}
                  placeholder="000.000.000-00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nome do convidado (opcional, para conferência)
                </label>
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Ex.: Maria Silva"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Observação (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Indicado pelo pastor / líder de célula"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Cole um CPF por linha (opcionalmente separado por ponto e vírgula com o nome)
              </label>
              <textarea
                rows={6}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'123.456.789-01; João Silva\n987.654.321-00; Maria Oliveira'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>
          )}

          {message && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[#1f2b45] text-white hover:bg-[#2b3c60] disabled:opacity-60 transition"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Liberar CPF(s) para Inscrição
          </button>
        </form>

        {/* Right: List of Authorized CPFs */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#1f2b45]">
              CPFs Liberados ({filteredList.length})
            </h2>
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar CPF ou nome..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#1f2b45]"
              />
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              Nenhum CPF liberado nesta turma ainda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {filteredList.map((item) => {
                const matchedReg = regByCpf.get(item.cpf_digits);
                return (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#1f2b45]">
                          {formatCPF(item.cpf_digits)}
                        </span>
                        {item.participant_name && (
                          <span className="font-semibold text-slate-700">
                            • {item.participant_name}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <div className="text-xs text-slate-500 mt-0.5">{item.notes}</div>
                      )}
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Liberado em {formatDateTimeBR(item.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {matchedReg ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Inscrito ({matchedReg.registration_code})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          Aguardando
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Remover liberação"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
