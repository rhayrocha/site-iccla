import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { ActivitiesConfigManager } from '@/components/admin/ActivitiesConfigManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelConfiguracoesPage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) redirect('/painel/login');
  if (staff.role !== 'secretaria') redirect('/painel/portaria');

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('activities')
    .select('*')
    .order('sort_order', { ascending: true });

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Configuração de Turmas, Vencimentos e Apostila
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Altere o ano das turmas, regras e datas de vencimento, abertura de inscrições e ative a
            cobrança da apostila do Seminário de Líderes quando o valor e a data forem definidos.
          </p>
        </div>

        <ActivitiesConfigManager activities={(data || []) as Activity[]} />
      </div>
    </AdminShell>
  );
}
