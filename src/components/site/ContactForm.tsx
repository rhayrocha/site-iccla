'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { ICCLA_INFO } from '@/lib/church-data';

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch(ICCLA_INFO.formspreeEndpoint, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        setStatus('success');
        form.reset();
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl shadow-lg border border-slate-200/80 p-6 sm:p-8 space-y-5"
    >
      <div>
        <label htmlFor="contact-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
          Nome Completo
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          placeholder="Seu nome"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] focus:ring-2 focus:ring-[#1f2b45]/15 outline-none transition text-sm"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
          E-mail
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          placeholder="seuemail@exemplo.com"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] focus:ring-2 focus:ring-[#1f2b45]/15 outline-none transition text-sm"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-sm font-semibold text-slate-700 mb-1.5"
        >
          Mensagem / Pedido de Oração
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          placeholder="Escreva sua mensagem ou pedido de oração aqui..."
          className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-[#1f2b45] focus:ring-2 focus:ring-[#1f2b45]/15 outline-none transition text-sm resize-y"
        />
      </div>

      {status === 'success' && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Mensagem enviada com sucesso! Nossa equipe entrará em contato em breve.</span>
        </div>
      )}

      {status === 'error' && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>Não foi possível enviar agora. Você também pode falar direto no WhatsApp da secretaria.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm bg-[#1f2b45] text-white hover:bg-[#2b3b5e] disabled:opacity-60 transition shadow-sm"
      >
        <Send className="w-4 h-4" />
        {status === 'submitting' ? 'Enviando...' : 'Enviar Mensagem'}
      </button>
    </form>
  );
}
