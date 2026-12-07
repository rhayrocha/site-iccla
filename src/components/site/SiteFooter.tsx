import React from 'react';
import Link from 'next/link';
import { MapPin, Instagram, Youtube, Lock, Phone, Mail } from 'lucide-react';
import { ICCLA_INFO } from '@/lib/church-data';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#161f33] text-slate-300 pt-16 pb-10 border-t border-white/10 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="space-y-4">
            <img
              src="/assets/logo-branca.png"
              alt="ICCLA Logo"
              className="h-14 w-auto object-contain"
            />
            <p className="text-sm text-slate-400 leading-relaxed">
              &ldquo;Lançando a Rede&rdquo; — Levando a luz da aurora da graça divina a todas as
              pessoas em Santa Cruz, Rio de Janeiro.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={ICCLA_INFO.units.jupiara.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram Sede Jupiara"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#c99b2e] hover:text-white flex items-center justify-center transition"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={ICCLA_INFO.units.sapucai.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram ICCLA Sapucaí"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#c99b2e] hover:text-white flex items-center justify-center transition"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={ICCLA_INFO.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube ICCLA"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#c99b2e] hover:text-white flex items-center justify-center transition"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-base mb-4">Navegação</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#inicio" className="hover:text-[#e3bc5a] transition">
                  Início
                </Link>
              </li>
              <li>
                <Link href="/inscricoes" className="text-[#e3bc5a] font-medium hover:underline">
                  Inscrições (ECCLA e Seminário)
                </Link>
              </li>
              <li>
                <Link href="/inscricoes/consultar" className="hover:text-[#e3bc5a] transition">
                  Consultar Minha Inscrição / QR Code
                </Link>
              </li>
              <li>
                <Link href="/#cultos" className="hover:text-[#e3bc5a] transition">
                  Nossos Cultos
                </Link>
              </li>
              <li>
                <Link href="/#unidades" className="hover:text-[#e3bc5a] transition">
                  Nossos Endereços
                </Link>
              </li>
              <li>
                <Link href="/#contribuir" className="hover:text-[#e3bc5a] transition">
                  Contribuição via PIX
                </Link>
              </li>
            </ul>
          </div>

          {/* Sede Jupiara */}
          <div>
            <h4 className="text-white font-semibold text-base mb-4">Sede Jupiara</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#d6ad3d] shrink-0 mt-1" />
                <span>
                  {ICCLA_INFO.units.jupiara.addressLine1}
                  <br />
                  {ICCLA_INFO.units.jupiara.addressLine2}
                </span>
              </li>
              <li>
                <a
                  href={ICCLA_INFO.units.jupiara.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition"
                >
                  Instagram: {ICCLA_INFO.units.jupiara.instagramHandle}
                </a>
              </li>
            </ul>
          </div>

          {/* Filial Sapucaí & Secretaria */}
          <div>
            <h4 className="text-white font-semibold text-base mb-4">ICCLA Sapucaí & Secretaria</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#d6ad3d] shrink-0 mt-1" />
                <span>
                  {ICCLA_INFO.units.sapucai.addressLine1}
                  <br />
                  {ICCLA_INFO.units.sapucai.addressLine2}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#d6ad3d] shrink-0" />
                <a
                  href={`https://wa.me/${ICCLA_INFO.whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition"
                >
                  {ICCLA_INFO.whatsappFormatted}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#d6ad3d] shrink-0" />
                <span>{ICCLA_INFO.email}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            © {year} <span className="text-white font-semibold">ICCLA</span> — Igreja Comunidade
            Cristã Luz da Aurora. Todos os direitos reservados.
          </div>
          <Link
            href="/painel"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition"
          >
            <Lock className="w-3.5 h-3.5 text-[#d6ad3d]" />
            Painel Secretaria & Portaria
          </Link>
        </div>
      </div>
    </footer>
  );
}
