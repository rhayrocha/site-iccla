'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Loader2, CheckCircle2, BookOpen } from 'lucide-react';
import type { Activity } from '@/types/database';

function ActivityConfigCard({ activity }: { activity: Activity }) {
  const router = useRouter();
  const [cohortYear, setCohortYear] = useState(activity.cohort_year);
  const [scheduleSummary, setScheduleSummary] = useState(activity.schedule_summary);
  const [amountReais, setAmountReais] = useState((activity.amount_cents / 100).toFixed(2));
  const [dueDays, setDueDays] = useState(activity.due_days_after_registration);
  const [firstDueDate, setFirstDueDate] = useState(activity.first_due_date || '');
  const [monthlyDueDay, setMonthlyDueDay] = useState(
    activity.monthly_due_day ? String(activity.monthly_due_day) : ''
  );
  const [accepting, setAccepting] = useState(activity.accepting_registrations);
  const [requiresAllowlist, setRequiresAllowlist] = useState(activity.requires_cpf_allowlist);

  // Apostila / Material Fee settings
  const [materialEnabled, setMaterialEnabled] = useState(activity.material_fee_enabled);
  const [materialLabel, setMaterialLabel] = useState(activity.material_fee_label);
  const [materialReais, setMaterialReais] = useState(
    activity.material_fee_cents ? (activity.material_fee_cents / 100).toFixed(2) : ''
  );
  const [materialDueDate, setMaterialDueDate] = useState(activity.material_fee_due_date || '');
  const [materialNote, setMaterialNote] = useState(activity.material_fee_note || '');
  const [generateForExisting, setGenerateForExisting] = useState(false);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    const parsedAmountCents = Math.round(Number(amountReais.replace(',', '.')) * 100);
    const parsedMatCents = materialReais.trim()
      ? Math.round(Number(materialReais.replace(',', '.')) * 100)
      : null;

    try {
      const res = await fetch(`/api/admin/activities/${encodeURIComponent(activity.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cohort_year: Number(cohortYear),
          schedule_summary: scheduleSummary,
          amount_cents: parsedAmountCents,
          due_days_after_registration: Number(dueDays),
          first_due_date: firstDueDate || null,
          monthly_due_day: monthlyDueDay ? Number(monthlyDueDay) : null,
          accepting_registrations: accepting,
          requires_cpf_allowlist: requiresAllowlist,
          material_fee_enabled: materialEnabled,
          material_fee_label: materialLabel,
          material_fee_cents: parsedMatCents,
          material_fee_due_date: materialDueDate || null,
          material_fee_note: materialNote || null,
          generateMaterialForExisting: materialEnabled && generateForExisting,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Erro ao salvar alterações.');
      } else {
        setMessage(
          json.generatedCount > 0
            ? `Configurações salvas e cobrança de apostila gerada/verificada para ${json.generatedCount} inscrito(s)!`
            : 'Configurações atualizadas com sucesso!'
        );
        setGenerateForExisting(false);
        router.refresh();
      }
    } catch {
      setError('Falha de comunicação ao salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#b6891e]">
            {activity.billing_mode === 'monthly'
              ? `Mensal (${activity.installments_count} parcelas)`
              : 'Pagamento Único'}
          </span>
          <h2 className="text-xl font-bold text-[#1f2b45]">{activity.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={accepting}
              onChange={(e) => setAccepting(e.target.checked)}
              className="w-4 h-4 accent-[#1f2b45]"
            />
            Inscrições Abertas no Site
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1f2b45] cursor-pointer">
            <input
              type="checkbox"
              checked={requiresAllowlist}
              onChange={(e) => setRequiresAllowlist(e.target.checked)}
              className="w-4 h-4 accent-[#1f2b45]"
            />
            Somente CPFs Liberados
          </label>
        </div>
      </div>

      {/* Cohort Year, Schedule & Due Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Ano da Turma</label>
          <input
            type="number"
            required
            value={cohortYear}
            onChange={(e) => setCohortYear(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Valor Principal (R$)
          </label>
          <input
            type="text"
            required
            value={amountReais}
            onChange={(e) => setAmountReais(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Prazo padrão (dias após inscrição)
          </label>
          <input
            type="number"
            min={0}
            max={90}
            required
            value={dueDays}
            onChange={(e) => setDueDays(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Data base 1º vencimento
          </label>
          <input
            type="date"
            value={firstDueDate}
            onChange={(e) => setFirstDueDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Resumo do Calendário (exibido na página pública)
          </label>
          <input
            type="text"
            required
            value={scheduleSummary}
            onChange={(e) => setScheduleSummary(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        {activity.billing_mode === 'monthly' && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Dia fixo das mensalidades (1 a 28)
            </label>
            <input
              type="number"
              min={1}
              max={28}
              value={monthlyDueDay}
              onChange={(e) => setMonthlyDueDay(e.target.value)}
              placeholder="Ex.: 5"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        )}
      </div>

      {/* Apostila / Extra Material Fee Configuration */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#c99b2e]" />
            <h3 className="text-sm font-bold text-[#1f2b45]">
              Cobrança Adicional / Taxa de Apostila
            </h3>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={materialEnabled}
              onChange={(e) => setMaterialEnabled(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span className={materialEnabled ? 'text-emerald-700' : 'text-slate-600'}>
              {materialEnabled ? 'Cobrança da Apostila ATIVA' : 'Cobrança DESATIVADA'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nome da Taxa
            </label>
            <input
              type="text"
              value={materialLabel}
              onChange={(e) => setMaterialLabel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Valor da Apostila (R$)
            </label>
            <input
              type="text"
              value={materialReais}
              onChange={(e) => setMaterialReais(e.target.value)}
              placeholder="Ex.: 45.00"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Data de Vencimento da Apostila
            </label>
            <input
              type="date"
              value={materialDueDate}
              onChange={(e) => setMaterialDueDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Aviso exibido ao público sobre a apostila
          </label>
          <input
            type="text"
            value={materialNote}
            onChange={(e) => setMaterialNote(e.target.value)}
            placeholder="Ex.: Taxa de apostila com valor e data a definir pela secretaria"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>

        {materialEnabled && (
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-950 bg-amber-50 p-3 rounded-xl border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={generateForExisting}
              onChange={(e) => setGenerateForExisting(e.target.checked)}
              className="w-4 h-4 accent-[#1f2b45]"
            />
            Também gerar cobrança da apostila agora para todos os inscritos já cadastrados nesta
            turma (sem duplicar cobranças existentes)
          </label>
        )}
      </div>

      {message && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#1f2b45] text-white hover:bg-[#2b3c60] disabled:opacity-60 transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Configurações
        </button>
      </div>
    </form>
  );
}

export function ActivitiesConfigManager({ activities }: { activities: Activity[] }) {
  return (
    <div className="space-y-6">
      {activities.map((act) => (
        <ActivityConfigCard key={act.id} activity={act} />
      ))}
    </div>
  );
}
