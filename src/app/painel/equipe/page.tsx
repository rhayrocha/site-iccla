import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { StaffManager } from '@/components/admin/StaffManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { StaffProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelEquipePage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) redirect('/painel/login');
  if (staff.role !== 'secretaria') redirect('/painel/portaria');

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('staff_profiles')
    .select('*')
    .order('role', { ascending: false })
    .order('full_name', { ascending: true });

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Gestão da Equipe (Secretaria & Portaria)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gerencie as contas de acesso ao painel. Usuários com função Portaria acessam
            exclusivamente a confirmação de presença, sem acesso a dados financeiros ou pessoais dos
            inscritos.
          </p>
        </div>

        <StaffManager staffList={(data || []) as StaffProfile[]} />
      </div>
    </AdminShell>
  );
}
