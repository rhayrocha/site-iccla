'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Users,
  CreditCard,
  CalendarCheck2,
  Settings,
  ScanLine,
  Shield,
  KeyRound,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { AuthenticatedStaff } from '@/lib/supabase/server';

export function AdminShell({
  staff,
  children,
}: {
  staff: AuthenticatedStaff;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const secretariaLinks = [
    { href: '/painel', label: 'Inscritos', icon: Users },
    { href: '/painel/pagamentos', label: 'Pagamentos', icon: CreditCard },
    { href: '/painel/encontros', label: 'Encontros & Presenças', icon: CalendarCheck2 },
    { href: '/painel/liberacoes', label: 'CPFs Liberados', icon: KeyRound },
    { href: '/painel/configuracoes', label: 'Turmas & Apostila', icon: Settings },
    { href: '/painel/portaria', label: 'Portaria / Scanner', icon: ScanLine },
    { href: '/painel/equipe', label: 'Equipe', icon: Shield },
  ];

  const portariaLinks = [
    { href: '/painel/portaria', label: 'Portaria & Confirmação de Presença', icon: ScanLine },
  ];

  const navItems = staff.role === 'secretaria' ? secretariaLinks : portariaLinks;

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/painel/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#161f33] text-white border-b border-white/10 sticky top-0 z-40 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href={staff.role === 'secretaria' ? '/painel' : '/painel/portaria'}>
              <img
                src="/assets/logo-branca.png"
                alt="ICCLA"
                className="h-9 w-auto object-contain"
              />
            </Link>
            <div className="hidden sm:block pl-3 border-l border-white/15">
              <div className="text-xs font-bold text-[#f0cb69] uppercase tracking-wider">
                {staff.role === 'secretaria' ? 'Painel da Secretaria' : 'Painel da Portaria'}
              </div>
              <div className="text-xs text-slate-300 truncate max-w-[220px]">{staff.fullName}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                staff.role === 'secretaria'
                  ? 'bg-[#d6ad3d] text-slate-950'
                  : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
              }`}
            >
              {staff.role === 'secretaria' ? 'Secretaria' : 'Portaria'}
            </span>

            <Link
              href="/"
              target="_blank"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 transition"
            >
              Ver Site
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/15 hover:bg-red-500/30 text-red-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Role-aware Sub-navigation (horizontally scrollable on mobile) */}
        <div className="bg-[#1f2b45] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 overflow-x-auto py-2 no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/painel'
                  ? pathname === '/painel'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-white text-[#1f2b45] shadow-sm'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
