'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, X, GraduationCap, QrCode, ShieldCheck } from 'lucide-react';

interface SiteHeaderProps {
  solid?: boolean;
}

export function SiteHeader({ solid = false }: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(solid);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (solid) {
      setScrolled(true);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [solid]);

  const isLightHeader = solid || scrolled;

  const navItems = [
    { label: 'Início', href: '/#inicio' },
    { label: 'Inscrições', href: '/inscricoes', highlight: true },
    { label: 'Quem Somos', href: '/#sobre' },
    { label: 'Programação', href: '/#cultos' },
    { label: 'Nossos Endereços', href: '/#unidades' },
    { label: 'Contribua', href: '/#contribuir' },
    { label: 'Contato', href: '/#contato' },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 no-print ${
        isLightHeader
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200/80 py-3'
          : 'bg-gradient-to-b from-slate-950/65 to-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 shrink-0" onClick={() => setMenuOpen(false)}>
          <img
            src={isLightHeader ? '/assets/logo-preta.png' : '/assets/logo-branca.png'}
            alt="ICCLA — Igreja Comunidade Cristã Luz da Aurora"
            className="h-11 sm:h-12 w-auto object-contain transition-opacity"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navItems.map((item) =>
            item.highlight ? (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-iccla-gold-gradient text-white shadow-sm hover:opacity-95 transition"
              >
                <GraduationCap className="w-4 h-4" />
                {item.label}
              </Link>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                  isLightHeader
                    ? 'text-slate-700 hover:text-[#1f2b45] hover:bg-slate-100'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            )
          )}
          <Link
            href="/inscricoes/consultar"
            className={`ml-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
              isLightHeader
                ? 'border-slate-300 text-slate-700 hover:border-[#1f2b45] hover:text-[#1f2b45]'
                : 'border-white/35 text-white hover:bg-white/15'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            Minha Inscrição
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          className={`lg:hidden inline-flex items-center justify-center p-2.5 rounded-xl border transition ${
            isLightHeader
              ? 'border-slate-200 text-slate-800 bg-slate-50 hover:bg-slate-100'
              : 'border-white/25 text-white bg-white/10 hover:bg-white/20'
          }`}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 shadow-xl px-4 pt-3 pb-6 mt-3 space-y-1.5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl text-base font-medium transition ${
                item.highlight
                  ? 'bg-amber-50 text-amber-950 border border-amber-200 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {item.highlight && <GraduationCap className="w-4 h-4 text-amber-700" />}
                {item.label}
              </span>
              {item.highlight && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-600 text-white">Novo</span>
              )}
            </Link>
          ))}

          <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
            <Link
              href="/inscricoes/consultar"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#1f2b45] text-white"
            >
              <QrCode className="w-4 h-4" />
              Meu QR Code
            </Link>
            <Link
              href="/painel"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700"
            >
              <ShieldCheck className="w-4 h-4" />
              Equipe
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
