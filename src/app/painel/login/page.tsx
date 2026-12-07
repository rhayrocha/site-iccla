'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export default function PainelLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr || !data.user) {
        setError('E-mail ou senha inválidos.');
        setLoading(false);
        return;
      }

      const role = data.user.app_metadata?.role;
      if (role !== 'secretaria' && role !== 'portaria') {
        await supabase.auth.signOut();
        setError('Este usuário não possui perfil de equipe (secretaria ou portaria).');
        setLoading(false);
        return;
      }

      router.push(role === 'secretaria' ? '/painel' : '/painel/portaria');
      router.refresh();
    } catch {
      setError('Falha de comunicação ao realizar login.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-iccla-navy-gradient flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block">
            <img
              src="/assets/logo-branca.png"
              alt="ICCLA"
              className="h-14 mx-auto object-contain"
            />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">Área Restrita da Equipe</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Acesso exclusivo para Secretaria e Equipe de Portaria da ICCLA
            </p>
          </div>
        </div>

        <form
          onSubmit={handleLogin}
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div>
            <label htmlFor="staff-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
              E-mail institucional
            </label>
            <input
              id="staff-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="secretaria@iccla.com.br"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Senha
            </label>
            <input
              id="staff-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-sm bg-[#1f2b45] text-white hover:bg-[#2c3d61] disabled:opacity-60 transition"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Entrando...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Acessar Painel
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para o site da ICCLA
          </Link>
        </div>
      </div>
    </div>
  );
}
