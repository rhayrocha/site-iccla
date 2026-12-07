'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { QrCode, Search, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { formatCPF } from '@/lib/utils';

interface FoundItem {
  publicToken: string;
  registrationCode: string;
  fullName: string;
  status: string;
  financialStatus: string;
  cohortYear: number;
  activity: { title: string; short_title: string; slug: string } | null;
}

export default function ConsultarInscricaoPage() {
  const [cpf, setCpf] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FoundItem[]>([]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const res = await fetch('/api/registrations/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cpf, identifier }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Inscrição não localizada.');
      } else {
        setResults(json.items || []);
      }
    } catch {
      setError('Erro de conexão ao consultar sua inscrição.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader solid />

      <main className="flex-1 pt-28 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold text-[#1f2b45]">Consultar Minha Inscrição</h1>
            <p className="text-sm text-slate-600">
              Acesse seu QR Code individual de presença, acompanhe mensalidades ou emita segunda via
              de pagamento.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200 space-y-5"
          >
            <div>
              <label htmlFor="lookup-cpf" className="block text-sm font-semibold text-slate-700 mb-1.5">
                CPF do Inscrito
              </label>
              <input
                id="lookup-cpf"
                type="text"
                inputMode="numeric"
                required
                value={cpf}
                onChange={(e) => setCpf(formatCPF(e.target.value))}
                placeholder="000.000.000-00"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/60 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
              />
            </div>

            <div>
              <label htmlFor="lookup-id" className="block text-sm font-semibold text-slate-700 mb-1.5">
                E-mail cadastrado ou Número de Inscrição
              </label>
              <input
                id="lookup-id"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="seuemail@exemplo.com ou ECCLA-2027-0001"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/60 focus:bg-white focus:border-[#1f2b45] outline-none text-sm"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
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
                  Consultando...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Localizar Inscrição
                </>
              )}
            </button>
          </form>

          {results.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Inscrições Encontradas ({results.length})
              </h2>
              {results.map((item) => (
                <Link
                  key={item.publicToken}
                  href={`/inscricoes/comprovante/${item.publicToken}`}
                  className="block bg-white rounded-2xl p-5 border border-slate-200 hover:border-[#c99b2e] shadow-sm transition"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-mono font-bold text-[#b6891e]">
                        {item.registrationCode}
                      </span>
                      <h3 className="font-bold text-[#1f2b45] mt-0.5">
                        {item.activity?.title || 'Atividade ICCLA'} (Turma {item.cohortYear})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{item.fullName}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f2b45] shrink-0">
                      Abrir QR Code
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
