'use client';

import React, { useState } from 'react';
import { Copy, Check, Building2, Church } from 'lucide-react';
import { ICCLA_INFO } from '@/lib/church-data';

export function PixGivingCard() {
  const [tab, setTab] = useState<'jupiara' | 'sapucai'>('jupiara');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const unit = ICCLA_INFO.units[tab];

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(value);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-lg border border-slate-200/80 p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-sm border border-teal-200">
          PIX
        </div>
        <div>
          <h4 className="text-lg font-bold text-[#1f2b45]">Contribuição via PIX</h4>
          <p className="text-xs text-slate-500">
            Escolha a congregação para entregar seu dízimo ou oferta
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl my-5">
        <button
          type="button"
          onClick={() => setTab('jupiara')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
            tab === 'jupiara'
              ? 'bg-[#1f2b45] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Church className="w-4 h-4 shrink-0" />
          Sede Jupiara
        </button>
        <button
          type="button"
          onClick={() => setTab('sapucai')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
            tab === 'sapucai'
              ? 'bg-[#1f2b45] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          ICCLA Sapucaí
        </button>
      </div>

      {/* Selected Congregation Details */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200">
            {tab === 'jupiara' ? 'Sede Jupiara' : 'Congregação Sapucaí'}
          </span>
          <span className="text-xs text-slate-500">Chave CNPJ</span>
        </div>

        {tab === 'sapucai' && (
          <div className="flex justify-center py-2">
            <img
              src="/assets/PIX.jpeg"
              alt="QR Code PIX ICCLA Sapucaí"
              className="w-44 h-44 object-contain rounded-2xl border border-slate-200 p-2 bg-white"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
          <div className="font-mono text-sm sm:text-base font-bold text-[#1f2b45] select-all">
            {unit.pixKey}
          </div>
          <button
            type="button"
            onClick={() => handleCopy(unit.pixKey)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1f2b45] text-white hover:bg-[#2c3d61] transition shrink-0"
          >
            {copiedKey === unit.pixKey ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                Copiado!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-50/80 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5 border border-slate-100">
          <div>
            <strong className="text-slate-800">Favorecido:</strong> {unit.beneficiary}
          </div>
          <div>
            <strong className="text-slate-800">CNPJ:</strong> {unit.cnpj}
          </div>
          <div>{unit.bankDetails}</div>
        </div>
      </div>
    </div>
  );
}
