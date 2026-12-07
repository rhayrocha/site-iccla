'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Shield, Loader2, CheckCircle2 } from 'lucide-react';
import type { StaffProfile, StaffRole } from '@/types/database';

export function StaffManager({ staffList }: { staffList: StaffProfile[] }) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('portaria');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Erro ao salvar colaborador.');
      } else {
        setMessage('Acesso da equipe cadastrado/atualizado com sucesso!');
        setFullName('');
        setEmail('');
        setPassword('');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#c99b2e]" />
          <h2 className="text-lg font-bold text-[#1f2b45]">Cadastrar / Atualizar Acesso</h2>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nome *</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex.: Irmão João (Portaria)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="portaria2@iccla.com.br"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Senha *</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Função / Nível de Acesso
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="portaria">Portaria (somente confirmação de presença)</option>
            <option value="secretaria">Secretaria (acesso administrativo completo)</option>
          </select>
        </div>

        {message && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-red-900 text-xs font-semibold">{error}</div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[#1f2b45] text-white"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Salvar Acesso
        </button>
      </form>

      <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#1f2b45]" />
          <h2 className="text-lg font-bold text-[#1f2b45]">
            Usuários da Equipe ({staffList.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
          {staffList.map((member) => (
            <div
              key={member.user_id}
              className="p-4 flex items-center justify-between gap-3 text-sm"
            >
              <div>
                <div className="font-bold text-[#1f2b45]">{member.full_name}</div>
                <div className="text-xs text-slate-500">{member.email}</div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                  member.role === 'secretaria'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                {member.role === 'secretaria' ? 'Secretaria' : 'Portaria'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
